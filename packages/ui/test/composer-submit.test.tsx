import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerChat, ComposerMessage } from "@erbium-ui/react/composer";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Composer } from "#blocks/composer";

// jsdom does no layout, which ProseMirror measures to keep the caret in view.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(),
  getClientRects: () => [],
});

type Message = ComposerMessage<unknown>;

const permission = {
  _tag: "Approval",
  id: "per_1",
  tool: "bash",
  prompt: "Allow?",
} as const;

const setup = async (chat: Partial<ComposerChat>, draft?: string) => {
  const stop = vi.fn<() => void>();
  const queue = createComposerQueue<Message>();

  const Chat = () => {
    const session = useComposerSession<Message>({
      queue,
      chat: { state: "finished", stop, ...chat },
      send: () => {},
    });

    return (
      <Composer.Root
        scopeKey="A"
        label="Prompt"
        defaultValue={draft}
        session={session}
      >
        <Composer.Status />
        <Composer.Input />
        <Composer.Toolbar>
          <Composer.Stop />
          <Composer.Submit />
        </Composer.Toolbar>
      </Composer.Root>
    );
  };

  render(<Chat />);
  await screen.findByRole("textbox");

  return { queue, stop };
};

const buttons = () =>
  screen.getAllByRole("button").map((button) => button.ariaLabel);

const press = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
};

describe("composer submit", () => {
  it.each([
    [{}, undefined, ["Send"]],
    [{}, "Hello", ["Send"]],
    [{ state: "working" }, undefined, ["Stop"]],
    [{ state: "working" }, "Hello", ["Stop", "Queue"]],
    [{ questions: [permission], state: "finished" }, "Hello", ["Queue"]],
  ] as const)(
    "in a chat with %o and %s written, offers %o",
    async (chat, draft, names) => {
      await setup(chat, draft);

      expect(buttons()).toStrictEqual(names);
    }
  );

  it("changes one icon in place, and holds still between Send and Queue", async () => {
    await setup({ state: "working" });
    const slot = document.querySelector('[data-slot="stateful-icon"]');

    const shown = () =>
      slot?.querySelector<HTMLElement>('[data-active="true"]')?.dataset.state;

    expect(shown()).toBe("stop");

    fireEvent.paste(screen.getByRole("textbox"), {
      clipboardData: {
        files: [],
        getData: (type: string) => (type === "text/plain" ? "Next" : ""),
        types: ["text/plain"],
      },
    });
    await screen.findByRole("button", { name: "Queue" });

    // The same element, so the icons cross over instead of being replaced.
    expect(slot?.isConnected).toBeTruthy();
    expect(shown()).toBe("queue");
    expect(slot?.querySelector('[data-state="answer"]')).toBeNull();
  });

  it("stops from the button beside it, and leaves the draft", async () => {
    const { stop } = await setup({ state: "working" }, "Hello");
    await press("Stop");

    expect(stop).toHaveBeenCalledOnce();
    expect(screen.getByRole("textbox").textContent).toBe("Hello");
  });

  it("stays within reach to say what it waits for", async () => {
    const { queue } = await setup({ isHydrating: true }, "Hello");
    const button = screen.getByRole("button", { name: "Send" });
    await press("Send");

    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("disabled")).toBeFalsy();
    expect(button.getAttribute("aria-description")).toBe("Loading the chat");
    expect([
      queue.getSnapshot().items.length,
      screen.getByRole("textbox").textContent,
    ]).toStrictEqual([0, "Hello"]);
  });

  it("says that the reply waits for the reader", async () => {
    await setup({ questions: [permission], state: "finished" });

    expect(screen.getByText("Waiting for your answer")).toBeDefined();
  });
});
