import { act, fireEvent, render, screen } from "@testing-library/react";
import { useMemo } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useEditorInstance } from "#editor/context";

import {
  Composer,
  createComposerQueue,
  useComposerAction,
  useComposerActions,
  useComposerRootSession,
  useComposerSession,
  useComposerSubmission,
} from "./index";
import type {
  ComposerChat,
  ComposerMessage,
  ComposerSessionOptions,
} from "./index";

type Message = ComposerMessage<unknown>;

type Options = ComposerSessionOptions<Message>;

const Box = () => {
  const editor = useEditorInstance();
  const { action, reason } = useComposerAction();
  const { submit } = useComposerActions();
  const submission = useComposerSubmission();
  const session = useComposerRootSession();

  return (
    <>
      <Composer.Input />
      <Composer.Submit>{action}</Composer.Submit>
      <Composer.Stop>also stop</Composer.Stop>
      <output aria-label="Reason">{reason}</output>
      <output aria-label="Sent now">{session?.now}</output>
      <output aria-label="Submission">{submission.kind}</output>
      <button
        type="button"
        onClick={() => {
          editor?.commands.setContent("written");
        }}
      >
        Write
      </button>
      <button
        type="button"
        onClick={() => {
          submit({ intent: "steer" });
        }}
      >
        Now
      </button>
    </>
  );
};

const settle = async (change: () => void) => {
  await act(async () => {
    change();
    // oxlint-disable-next-line promise/avoid-new -- lets the host's promises run out.
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
};

/** A host whose prompts each test takes or refuses by hand. */
const setup = async (
  initial: Partial<ComposerChat> = {},
  options: Partial<Options> = {}
) => {
  const queue = createComposerQueue<Message>();
  const stop = vi.fn<() => void>();

  const sent: {
    text: string;
    signal: AbortSignal;
    take: () => void;
    refuse: (reason: string) => void;
  }[] = [];

  const send: Options["send"] = async ({ markdown }, { signal }) => {
    // oxlint-disable-next-line promise/avoid-new -- the test settles it.
    await new Promise<void>((resolve, reject) => {
      sent.push({
        signal,
        refuse: (reason) => {
          reject(new Error(reason));
        },
        take: resolve,
        text: markdown,
      });
    });
  };

  const Host = ({ chat }: { chat: Partial<ComposerChat> }) => {
    const session = useComposerSession<Message>({
      queue,
      send,
      chat: { status: "ready", stop, ...chat },
      ...options,
    });

    return (
      <Composer.Root scopeKey="A" label="Prompt" session={session}>
        <Box />
      </Composer.Root>
    );
  };

  const { rerender } = render(<Host chat={initial} />);
  await screen.findByRole("textbox");

  return {
    queue,
    sent,

    stop,
    chat: async (chat: Partial<ComposerChat>) => {
      await settle(() => {
        rerender(<Host chat={chat} />);
      });
    },
    click: async (name: string, init?: MouseEventInit) => {
      await settle(() => {
        fireEvent.click(screen.getByRole("button", { name }), init);
      });
    },
    press: async (key: string) => {
      await settle(() => {
        fireEvent.keyDown(screen.getByRole("textbox"), { key });
      });
    },
    text: () => screen.getByRole("textbox").textContent,
    waiting: () =>
      queue
        .getSnapshot()
        .items.map(({ message, status }) => `${message.markdown}:${status}`),
  };
};

const action = () =>
  document.querySelector<HTMLElement>("[data-action]")?.dataset.action;

const sentNow = () => screen.getByLabelText("Sent now").textContent;

const submission = () => screen.getByLabelText("Submission").textContent;

describe(useComposerSession, () => {
  it("sends, stops and sends again through one button", async () => {
    const { chat, click, sent, stop, text } = await setup();
    await click("Write");

    expect(action()).toBe("send");

    await click("send");
    await chat({ status: "submitted" });

    // On its way: the draft stays until the host has it, and can be called back.
    expect([action(), text()]).toStrictEqual(["stop", "written"]);

    await settle(() => sent[0]?.take());

    expect([action(), text()]).toStrictEqual(["stop", ""]);

    await click("stop");
    await chat({ status: "ready" });

    expect(stop).toHaveBeenCalledOnce();
    expect(action()).toBe("send");
  });

  it("takes the start of the reply for the host's answer", async () => {
    const { chat, click, text } = await setup();
    await click("Write");
    await click("send");
    await chat({ status: "submitted" });
    await chat({ status: "streaming" });

    expect(text()).toBe("");
    expect(submission()).toBe("idle");
  });

  it("gives a prompt back without an error when it is stopped on its way", async () => {
    const { chat, click, sent, text } = await setup();
    await click("Write");
    await click("send");
    await chat({ status: "submitted" });
    await click("stop");

    expect(sent[0]?.signal.aborted).toBeTruthy();

    await settle(() => sent[0]?.refuse("Aborted"));
    await chat({ status: "ready" });

    expect([action(), text(), submission()]).toStrictEqual([
      "send",
      "written",
      "idle",
    ]);
  });

  it("keeps a refused prompt and says why", async () => {
    const { click, sent, text } = await setup();
    await click("Write");
    await click("send");
    await settle(() => sent[0]?.refuse("Offline"));

    expect([text(), submission()]).toStrictEqual(["written", "rejected"]);
  });

  it("queues during a reply, keeps Stop beside it, and sends in turn", async () => {
    const { chat, click, press, sent, waiting } = await setup({
      status: "streaming",
    });

    expect(screen.queryByRole("button", { name: "also stop" })).toBeNull();

    await click("Write");

    expect(action()).toBe("queue");
    expect(screen.getByRole("button", { name: "also stop" })).toBeDefined();

    await press("Enter");

    expect([waiting(), sent.length]).toStrictEqual([["written:waiting"], 0]);

    await chat({ status: "ready" });

    expect(sent.map(({ text }) => text)).toStrictEqual(["written"]);
  });

  it("keeps Stop in the page to move in and out, out of reach while hidden", async () => {
    const stop = vi.fn<() => void>();

    const Host = ({ status }: Pick<ComposerChat, "status">) => (
      <Composer.Root
        scopeKey="A"
        label="Prompt"
        defaultValue="written"
        session={useComposerSession<Message>({
          chat: { status, stop },
          queue: useMemo(() => createComposerQueue<Message>(), []),
          send: () => {},
        })}
      >
        <Composer.Input />
        <Composer.Stop keepMounted>Stop</Composer.Stop>
      </Composer.Root>
    );

    const { rerender } = render(<Host status="ready" />);
    await screen.findByRole("textbox");
    const button = screen.getByText("Stop");

    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    expect([button.hasAttribute("inert"), button.dataset.hidden]).toStrictEqual(
      [true, ""]
    );

    rerender(<Host status="streaming" />);

    expect(screen.getByRole("button", { name: "Stop" })).toBe(button);
    expect(button.dataset.hidden).toBeUndefined();
  });

  it("holds the queue after Stop, until it is resumed", async () => {
    const { chat, click, sent, waiting } = await setup({ status: "streaming" });
    await click("Write");
    await click("queue");
    await click("stop");
    await chat({ status: "ready" });

    expect(sent).toStrictEqual([]);
    expect(action()).toBe("resume");

    await click("resume");

    expect(waiting()).toStrictEqual(["written:sending"]);
  });

  it("puts a queued prompt back in line when it is stopped on its way", async () => {
    const { chat, click, sent, waiting } = await setup({
      status: "streaming",
    });

    await click("Write");
    await click("queue");
    await chat({ status: "ready" });
    await chat({ status: "submitted" });
    await click("stop");
    await settle(() => sent[0]?.refuse("Aborted"));
    await chat({ status: "ready" });

    expect(waiting()).toStrictEqual(["written:waiting"]);
    expect(sent).toHaveLength(1);
    expect(action()).toBe("resume");
  });

  it("holds the queue after a failed reply, and retries a refused prompt", async () => {
    const { chat, click, sent, waiting } = await setup({
      status: "streaming",
    });

    await click("Write");
    await click("queue");
    await chat({ status: "error" });

    expect(sent).toStrictEqual([]);

    await click("resume");
    await settle(() => sent[0]?.refuse("Offline"));

    expect(waiting()).toStrictEqual(["written:failed"]);

    await click("resume");

    expect(sent).toHaveLength(2);
  });

  it("stops with Escape, and never with Enter or a double click", async () => {
    const { click, press, stop } = await setup({ status: "streaming" });
    await press("Enter");
    await click("stop", { detail: 2 });

    expect(stop).not.toHaveBeenCalled();

    await press("Escape");

    expect(stop).toHaveBeenCalledOnce();
  });

  it("steers the reply, and queues what it did not take", async () => {
    const steer = vi
      .fn<NonNullable<Options["steer"]>>()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const { click, waiting } = await setup({ status: "streaming" }, { steer });

    expect(sentNow()).toBe("steer");

    await click("Write");
    await click("Now");

    expect(waiting()).toStrictEqual([]);

    await click("Write");
    await click("Now");

    expect(waiting()).toStrictEqual(["written:waiting"]);
  });

  it("interrupts a reply that cannot be steered, and sends next", async () => {
    const { chat, click, sent, stop } = await setup({
      status: "streaming",
    });

    expect(sentNow()).toBe("interrupt");

    await click("Write");
    await click("Now");

    expect(stop).toHaveBeenCalledOnce();

    await chat({ status: "ready" });

    expect(sent.map(({ text }) => text)).toStrictEqual(["written"]);
  });

  it("keeps what is written during a question for after its answer", async () => {
    const { chat, click, sent, waiting } = await setup({ interrupts: [{}] });
    await click("Write");
    await click("queue");

    expect(waiting()).toStrictEqual(["written:waiting"]);
    expect(sent).toStrictEqual([]);

    await chat({ interrupts: [{}], status: "streaming" });
    await chat({ status: "ready" });

    expect(sent).toHaveLength(1);
  });

  it("answers a question that takes text with the draft", async () => {
    const answer = vi.fn<NonNullable<Options["answer"]>>();

    const { click, sent, text, waiting } = await setup(
      { interrupts: [{}] },
      { answer }
    );

    await click("Write");
    await click("answer");

    expect(
      answer.mock.calls.map(([message]) => message.markdown)
    ).toStrictEqual(["written"]);
    expect([text(), sent.length, waiting().length]).toStrictEqual(["", 0, 0]);
  });

  it("sends nothing while the transcript loads", async () => {
    const loading = await setup({ isHydrating: true });
    await loading.click("Write");
    await loading.press("Enter");

    expect(loading.text()).toBe("written");
    expect(screen.getByLabelText("Reason").textContent).toBe("loading");
    expect(loading.sent).toStrictEqual([]);
  });

  it("holds queued prompts while the host asks, and never sends around them", async () => {
    const { chat, click, sent, waiting } = await setup(
      { status: "streaming" },
      { holdQueue: true }
    );

    await click("Write");
    await click("queue");
    await chat({ status: "ready" });
    await click("Write");
    await click("queue");

    expect(sent).toStrictEqual([]);
    expect(waiting()).toHaveLength(2);
  });
});
