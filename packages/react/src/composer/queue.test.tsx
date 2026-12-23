import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  Composer,
  createComposerDraft,
  createComposerQueue,
  useComposerActions,
  useComposerAvailability,
  useComposerQueue,
} from "./index";
import type { ComposerQueue } from "./index";

const labels = (queue: ComposerQueue<string>) =>
  queue
    .getSnapshot()
    .items.map(({ message, status }) => `${message}:${status}`);

const filled = (...messages: string[]) => {
  const queue = createComposerQueue<string>();
  const ids = messages.map((message) => queue.add(message));

  return { queue, id: (index: number) => ids[index] ?? "" };
};

const settle = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

describe(createComposerQueue, () => {
  it("keeps a prompt until the host takes it, and never reorders ahead of it", async () => {
    const { queue, id } = filled("a", "b", "c");
    let take!: () => void;

    const sending = queue.sendNext(async () => {
      // oxlint-disable-next-line promise/avoid-new -- the host controls when it takes the prompt.
      await new Promise<void>((resolve) => {
        take = resolve;
      });
    });

    queue.move(id(2), 0);

    expect(queue.take(id(0))).toBeNull();
    expect(labels(queue)).toStrictEqual([
      "a:sending",
      "c:waiting",
      "b:waiting",
    ]);

    take();
    await sending;

    expect(labels(queue)).toStrictEqual(["c:waiting", "b:waiting"]);
  });

  it("holds the queue behind a failure until it is retried or removed", async () => {
    const { queue, id } = filled("a", "b");

    const send = vi
      .fn<(message: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);

    await queue.sendNext(send);
    await queue.sendNext(send);

    expect(send).toHaveBeenCalledOnce();
    expect(queue.getSnapshot().items[0]).toMatchObject({
      status: "failed",
      reason: "offline",
    });

    queue.retry(id(0));
    await queue.sendNext(send);
    await queue.sendNext(send);

    expect(send.mock.calls.map(([message]) => message)).toStrictEqual([
      "a",
      "a",
      "b",
    ]);
  });

  it("sends nothing while paused, and forgets the pause with its last prompt", async () => {
    const { queue, id } = filled("a");
    const send = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

    queue.pause();
    await queue.sendNext(send);

    expect(send).not.toHaveBeenCalled();
    expect(queue.take(id(0))).toBe("a");

    queue.add("b");
    await queue.sendNext(send);

    expect(send).toHaveBeenCalledOnce();
  });
});

describe("steering", () => {
  it("goes ahead of the ones that wait, and leaves once the reply takes it in", async () => {
    const { queue, id } = filled("a", "b", "c");
    let settleSteer!: (taken: boolean) => void;

    const steering = queue.steer(
      id(2),
      async () =>
        // oxlint-disable-next-line promise/avoid-new -- the reply decides when it takes the prompt.
        await new Promise<boolean>((resolve) => {
          settleSteer = resolve;
        })
    );

    queue.move(id(1), 0);

    expect(queue.take(id(2))).toBeNull();
    expect(labels(queue)).toStrictEqual([
      "c:steering",
      "b:waiting",
      "a:waiting",
    ]);

    settleSteer(true);
    await steering;

    expect(labels(queue)).toStrictEqual(["b:waiting", "a:waiting"]);
  });

  it("waits for its own turn when the reply ended first, and keeps a failure", async () => {
    const { queue, id } = filled("a", "b");
    await queue.steer(id(1), async () => await Promise.resolve(false));

    expect(labels(queue)).toStrictEqual(["b:waiting", "a:waiting"]);

    await queue.steer(
      id(0),
      async () => await Promise.reject(new Error("offline"))
    );

    expect(queue.getSnapshot().items[0]).toMatchObject({
      message: "a",
      status: "failed",
      reason: "offline",
    });
  });
});

const Host = ({
  queue,
  ready,
  send,
}: {
  queue: ComposerQueue<string>;
  ready: boolean;
  send: (message: string) => Promise<void>;
}) => <output>{useComposerQueue(queue, { ready, send }).items.length}</output>;

describe(useComposerQueue, () => {
  it("sends one prompt each time the host is ready, and survives a visit elsewhere", async () => {
    const { queue } = filled("a", "b");
    const sent: string[] = [];
    let busy = false;

    const send = async (message: string) => {
      busy = true;
      sent.push(message);
      await Promise.resolve();
    };

    const view = () => <Host queue={queue} ready={!busy} send={send} />;

    const { rerender, unmount } = render(
      <Host queue={queue} ready={false} send={send} />
    );

    expect(sent).toStrictEqual([]);

    rerender(view());
    rerender(view());
    await settle();

    expect(sent).toStrictEqual(["a"]);

    unmount();

    busy = false;
    render(view());
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("0");
    });

    expect(sent).toStrictEqual(["a", "b"]);
  });
});

const picture = { scope: "A", id: "1", kind: "image", label: "cat.png" };

const queued = createComposerDraft({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "reference", attrs: picture },
        { type: "text", text: " Crop this" },
      ],
    },
  ],
});

const Edit = () => {
  const { load, snapshot } = useComposerActions();

  return (
    <>
      <output>{useComposerAvailability()}</output>
      <button
        type="button"
        onClick={(event) => {
          const file = new File(["x"], "cat.png", { type: "image/png" });
          const loaded = load(queued, [{ file, id: "1", result: "remote" }]);
          event.currentTarget.value = String(loaded);
        }}
      >
        Edit
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.currentTarget.value = JSON.stringify(
            snapshot()?.attachments.map(({ result }) => result)
          );
        }}
      >
        Read
      </button>
    </>
  );
};

describe("editing a queued prompt", () => {
  it("loads it with its files, and never over unsent text", async () => {
    render(
      <Composer.Root
        scopeKey="A"
        label="Prompt"
        attachments={{ upload: async () => await Promise.resolve("new") }}
        onSubmit={() => {}}
      >
        <Composer.Input />
        <Edit />
      </Composer.Root>
    );

    const input = await screen.findByRole("textbox");

    const edit = screen.getByRole<HTMLButtonElement>("button", {
      name: "Edit",
    });

    const read = screen.getByRole<HTMLButtonElement>("button", {
      name: "Read",
    });

    act(() => {
      edit.click();
    });

    expect(input.textContent).toBe("@cat.png Crop this");
    expect(screen.getByRole("status").textContent).toBe("ready");

    act(() => {
      read.click();
    });

    expect(read.value).toBe('["remote"]');

    act(() => {
      edit.click();
    });

    expect(edit.value).toBe("false");
  });
});
