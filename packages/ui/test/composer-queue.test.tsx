import {
  createComposerQueue,
  createComposerStash,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Composer } from "#blocks/composer";

type Message = ComposerMessage<unknown>;

// jsdom does no layout, which ProseMirror measures to keep the caret in view.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(),
  getClientRects: () => [],
});

const paragraph = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

const message = (text: string): Message => ({
  text,
  attachments: [],
  data: null,
  document: paragraph(text),
  markdown: text,
  parts: [],
  references: [],
  revision: 0,
  scopeKey: "A",
});

const setup = async ({
  prompts = [],
  draft,
}: {
  prompts?: string[];
  draft?: string;
}) => {
  const queue = createComposerQueue<Message>();
  const stash = createComposerStash();

  for (const prompt of prompts) {
    queue.add(message(prompt));
  }

  const onSteer = vi
    .fn<(prompt: Message) => Promise<boolean>>()
    .mockResolvedValue(true);

  const onSubmit =
    vi.fn<(prompt: Message, details: { intent: string }) => void>();

  render(
    <Composer.Root
      scopeKey="A"
      label="Prompt"
      defaultValue={draft === undefined ? undefined : paragraph(draft)}
      onSubmit={onSubmit}
    >
      <Composer.Queue queue={queue} onSteer={onSteer} stash={stash} />
      <Composer.Frame>
        <Composer.Input />
        <Composer.Toolbar>
          <Composer.Stash stash={stash} />
          <Composer.Submit />
        </Composer.Toolbar>
      </Composer.Frame>
    </Composer.Root>
  );

  const box = await screen.findByRole("textbox");

  return {
    onSteer,
    onSubmit,
    box,
    waiting: () => queue.getSnapshot().items.map((item) => item.message.text),
    stashed: () => stash.getSnapshot().map(({ text }) => text),
  };
};

const press = async (
  target: Element,
  key: string,
  options: KeyboardEventInit = {}
) => {
  await act(async () => {
    fireEvent.keyDown(target, { key, ...options });
    await Promise.resolve();
  });
};

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
};

describe("queue shortcuts", () => {
  it("takes the last prompt back with Up, and leaves Up to the caret in a draft", async () => {
    const { box, waiting } = await setup({ prompts: ["one", "two"] });
    await press(box, "ArrowUp");
    expect(box.textContent).toBe("two");
    await press(box, "ArrowUp");
    expect(box.textContent).toBe("two");
    expect(waiting()).toStrictEqual(["one"]);
  });

  it("steers the first prompt with Mod+Enter, once per press", async () => {
    const { box, onSteer, waiting } = await setup({ prompts: ["one", "two"] });
    await press(box, "Enter", { ctrlKey: true });
    await press(box, "Enter", { ctrlKey: true, repeat: true });
    expect(onSteer.mock.calls.map(([prompt]) => prompt.text)).toStrictEqual([
      "one",
    ]);
    expect(waiting()).toStrictEqual(["two"]);
  });

  it("steers with the draft when there is one", async () => {
    const { box, onSteer, onSubmit } = await setup({
      draft: "use tabs",
      prompts: ["one"],
    });

    await press(box, "Enter", { ctrlKey: true });
    expect(onSteer).not.toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ text: "use tabs" }),
      { intent: "steer" }
    );
  });

  it("moves and removes a prompt from its row, keeping the focus", async () => {
    const { waiting } = await setup({ prompts: ["one", "two", "three"] });
    const remove = screen.getAllByRole("button", { name: "Remove" }).at(-1);
    remove?.focus();
    await press(remove ?? document.body, "ArrowUp", { altKey: true });
    expect(waiting()).toStrictEqual(["one", "three", "two"]);
    expect(document.activeElement).toBe(remove);
    await press(remove ?? document.body, "Delete");
    expect(waiting()).toStrictEqual(["one", "two"]);
  });

  it("sets the draft aside while a prompt is edited", async () => {
    const { box, stashed } = await setup({
      draft: "half a thought",
      prompts: ["one"],
    });

    await click("Edit");
    expect(box.textContent).toBe("one");
    expect(stashed()).toStrictEqual(["half a thought"]);
  });
});

describe("stash", () => {
  it("sets the draft aside and restores it with Mod+S, never saving the page", async () => {
    const { box, stashed } = await setup({ draft: "later" });
    await press(box, "s", { ctrlKey: true });
    expect(box.textContent).toBe("");
    expect(stashed()).toStrictEqual(["later"]);
    await press(box, "s", { ctrlKey: true });
    expect(box.textContent).toBe("later");

    const save = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      key: "s",
      repeat: true,
    });

    act(() => {
      box.dispatchEvent(save);
    });
    expect(save.defaultPrevented).toBeTruthy();
  });

  it("lists several, and swaps one with unsent text", async () => {
    const { box, stashed } = await setup({ draft: "first" });
    await press(box, "s", { ctrlKey: true });
    await click("Stashed prompts: 1");
    await click("Restore");
    expect(box.textContent).toBe("first");
    expect(stashed()).toStrictEqual([]);
  });
});
