import {
  createComposerDraft,
  createComposerQueue,
  createComposerStash,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type {
  ComposerDraft,
  ComposerMessage,
  ComposerSessionOptions,
} from "@erbium-ui/react/composer";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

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

type Options = ComposerSessionOptions<Message>;

const send = vi.fn<Options["send"]>();

/** A composer in a chat whose reply is running, unless told otherwise. */
const Chat = ({
  children,
  draft,
  history,
  ...options
}: Partial<Options> & {
  children: ReactNode;
  draft?: ComposerDraft["document"] | string;
  history?: ComposerDraft[];
}) => {
  const session = useComposerSession<Message>({
    send,
    chat: { status: { type: "busy" } },
    ...options,
  });

  return (
    <Composer.Root
      scopeKey="A"
      label="Prompt"
      defaultValue={draft}
      history={history}
      session={session}
    >
      {children}
    </Composer.Root>
  );
};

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

  const steer = vi.fn<NonNullable<Options["steer"]>>().mockResolvedValue(true);

  render(
    <Chat
      queue={queue}
      steer={steer}
      draft={draft === undefined ? undefined : paragraph(draft)}
    >
      <Composer.Queue stash={stash} />
      <Composer.Stash stash={stash} />
      <Composer.Frame>
        <Composer.Input />
        <Composer.Toolbar>
          <Composer.Stop />
          <Composer.Submit />
        </Composer.Toolbar>
      </Composer.Frame>
    </Chat>
  );

  const box = await screen.findByRole("textbox");

  return {
    box,
    steer,
    waiting: () => queue.getSnapshot().items.map((item) => item.message.text),
    stashed: () => JSON.stringify(stash.getSnapshot()?.draft.document ?? null),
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

  it("never passes over a prompt that cannot be edited for an older one", async () => {
    const queue = createComposerQueue<Message>();
    queue.add(message("older"));
    queue.add({
      ...message("with a file"),
      attachments: [
        { id: "1", kind: "file", label: "a.txt", result: {}, scope: "A" },
      ],
    });
    render(
      <Chat
        queue={queue}
        history={[createComposerDraft(paragraph("with a file"))]}
      >
        <Composer.Queue />
        <Composer.Input />
      </Chat>
    );
    const box = await screen.findByRole("textbox");
    await press(box, "ArrowUp");

    expect(box.textContent).toBe("with a file");
    expect(queue.getSnapshot().items).toHaveLength(2);
  });

  it("steers the first prompt with Mod+Enter, once per press", async () => {
    const { box, steer, waiting } = await setup({ prompts: ["one", "two"] });
    await press(box, "Enter", { ctrlKey: true });
    await press(box, "Enter", { ctrlKey: true, repeat: true });

    expect(steer.mock.calls.map(([prompt]) => prompt.text)).toStrictEqual([
      "one",
    ]);
    expect(waiting()).toStrictEqual(["two"]);
  });

  it("steers with the draft when there is one", async () => {
    const { box, steer, waiting } = await setup({
      draft: "use tabs",
      prompts: ["one"],
    });

    await press(box, "Enter", { ctrlKey: true });
    await waitFor(() => {
      expect(steer.mock.calls.map(([prompt]) => prompt.text)).toStrictEqual([
        "use tabs",
      ]);
    });

    expect(waiting()).toStrictEqual(["one"]);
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
    expect(stashed()).toContain("half a thought");
  });

  it("never pushes a draft out of the stash to edit a prompt", async () => {
    const { box, stashed } = await setup({
      draft: "half a thought",
      prompts: ["one", "two"],
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0] ?? box);

    expect(box.textContent).toBe("one");
    expect(
      screen.getByRole("button", { name: "Edit" }).hasAttribute("disabled")
    ).toBeTruthy();
    expect(stashed()).toContain("half a thought");
  });

  it("queues, then takes the prompt back with Up from the box that follows", async () => {
    const queue = createComposerQueue<Message>();

    render(
      <Chat queue={queue} draft="run the tests">
        <Composer.Queue />
        <Composer.Input />
      </Chat>
    );

    const sent = await screen.findByRole("textbox");
    sent.focus();
    await press(sent, "Enter");
    await screen.findByText("run the tests", {
      selector: '[data-slot="item-title"]',
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole("textbox"));
      expect(document.activeElement).not.toBe(sent);
    });
    const box = screen.getByRole("textbox");
    await press(box, "ArrowUp");

    expect(box.textContent).toBe("run the tests");
    expect(queue.getSnapshot().items).toStrictEqual([]);
  });
});

const heldFile = (name: string, type: string, text: string) => ({
  id: name,
  file: new File([text], name, { type }),
  result: null,
});

const chipOf = (id: string) => ({
  type: "reference",
  attrs: { id, kind: "file", label: id, scope: "A" },
});

describe("stash", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the prompt as Markdown on focus, and its files in their viewers", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:held");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue();

    const stash = createComposerStash();

    render(
      <Composer.Root scopeKey="A" label="Prompt" onSubmit={() => {}}>
        <Composer.Stash stash={stash} />
        <Composer.Input />
      </Composer.Root>
    );
    await screen.findByRole("textbox");
    act(() => {
      stash.set({
        draft: createComposerDraft({
          type: "doc",
          content: [
            {
              type: "heading",
              attrs: { level: 2 },
              content: [{ type: "text", text: "The plan" }],
            },
            {
              type: "paragraph",
              content: [chipOf("notes.md"), chipOf("run.log")],
            },
          ],
        }),
        uploads: [
          heldFile("notes.md", "", "### Notes inside"),
          heldFile("run.log", "text/plain", "### not a heading"),
        ],
      });
    });
    act(() => {
      screen.getByRole("button", { name: "1 stashed" }).focus();
    });

    await expect(
      screen.findByRole("heading", { name: "The plan" }, { timeout: 5000 })
    ).resolves.toBeDefined();
    await expect(
      screen.findByRole("heading", { name: "Notes inside" }, { timeout: 5000 })
    ).resolves.toBeDefined();
    await expect(screen.findByText("### not a heading")).resolves.toBeDefined();
    expect(screen.getByText("Click to restore")).toBeDefined();
  });

  it("shows a stashed prompt above the box, and restores it once", async () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const { box, stashed } = await setup({ draft: "later" });

    expect(screen.queryByRole("button", { name: "1 stashed" })).toBeNull();

    await press(box, "s", { code: "KeyS", ctrlKey: true });
    await click("1 stashed");

    expect(box.textContent).toBe("later");
    expect(stashed()).toBe("null");
    expect(screen.queryByRole("button", { name: "1 stashed" })).toBeNull();
  });

  it("removes the stashed prompt, and leaves the draft alone", async () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const { box, stashed } = await setup({ draft: "later" });
    await press(box, "s", { code: "KeyS", ctrlKey: true });
    await click("Remove");

    expect(stashed()).toBe("null");
    expect(box.textContent).toBe("");
    expect(screen.queryByRole("button", { name: "1 stashed" })).toBeNull();

    await waitFor(() => {
      expect(document.activeElement).toBe(box);
    });
  });

  it.each([
    ["MacIntel", { ctrlKey: true }],
    ["Win32", { altKey: true }],
  ])("sets the draft aside and restores it on %s", async (platform, keys) => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
    const { box, stashed } = await setup({ draft: "later" });
    await press(box, "s", { code: "KeyS", ...keys });

    expect(box.textContent).toBe("");
    expect(stashed()).toContain("later");
    expect(screen.getByRole("button", { name: "1 stashed" })).toBeDefined();

    await press(box, "s", { code: "KeyS", ...keys });

    expect(box.textContent).toBe("later");
    expect(stashed()).toBe("null");
  });

  it.each([
    ["MacIntel", { metaKey: true }],
    ["Win32", { ctrlKey: true }],
  ])("leaves saving the page to the browser on %s", async (platform, keys) => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
    const { box, stashed } = await setup({ draft: "later" });

    // `true` when nothing prevented the browser's own action.
    expect(
      fireEvent.keyDown(box, { key: "s", code: "KeyS", ...keys })
    ).toBeTruthy();
    expect(box.textContent).toBe("later");
    expect(stashed()).toBe("null");
  });
});
