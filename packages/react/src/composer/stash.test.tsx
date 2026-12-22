import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  Composer,
  createComposerDraft,
  createComposerStash,
  useComposerActions,
  useComposerKeys,
  useComposerStash,
} from "./index";
import type { ComposerStash, ComposerStashItem } from "./index";

const draftOf = (text: string) =>
  createComposerDraft({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  });

const held = (text: string) => ({
  text,
  draft: draftOf(text),
  uploads: [],
});

const texts = (stash: ComposerStash) =>
  stash.getSnapshot().map(({ text }) => text);

describe(createComposerStash, () => {
  it("takes the latest draft first, and only the last one interrupted a send", () => {
    const stash = createComposerStash();
    const first = stash.add(held("a"));
    stash.add(held("b"));
    expect(texts(stash)).toStrictEqual(["b", "a"]);
    expect(stash.takeInterrupted()?.text).toBe("b");
    expect(stash.takeInterrupted()).toBeNull();
    expect(stash.take(first)?.text).toBe("a");
  });

  it("reads storage when it is first shown, and writes every change", () => {
    const stored: ComposerStashItem[] = [{ ...held("old"), id: "1" }];
    const read = vi.fn<() => ComposerStashItem[]>(() => stored);
    const write = vi.fn<(items: readonly ComposerStashItem[]) => void>();
    const stash = createComposerStash({ read, write });
    expect(read).not.toHaveBeenCalled();
    stash.subscribe(() => {});
    stash.add(held("new"));
    expect(texts(stash)).toStrictEqual(["new", "old"]);
    expect(write).toHaveBeenLastCalledWith(stash.getSnapshot());
    expect(read).toHaveBeenCalledOnce();
  });
});

const Keys = ({ stash }: { stash: ComposerStash }) => {
  const { stash: setAside, restore } = useComposerStash(stash);
  const { submit } = useComposerActions();

  useComposerKeys((event) => {
    if (event.key === "F2") {
      return setAside() || restore();
    }

    if (event.key === "F3") {
      submit({ intent: "steer" });

      return true;
    }

    return false;
  });

  return null;
};

const setup = async (text: string) => {
  const stash = createComposerStash();
  const intents: string[] = [];

  render(
    <Composer.Root
      scopeKey="A"
      label="Prompt"
      defaultValue={draftOf(text).document}
      onSubmit={(message, { intent }) => {
        intents.push(`${intent}:${message.text}`);
      }}
    >
      <Composer.Input />
      <Keys stash={stash} />
    </Composer.Root>
  );

  const box = await screen.findByRole("textbox");

  return { stash, intents, box };
};

const press = (key: string, options: KeyboardEventInit = {}) => {
  act(() => {
    fireEvent.keyDown(screen.getByRole("textbox"), { key, ...options });
  });
};

describe(useComposerStash, () => {
  it("sets the draft aside and brings it back with the same key", async () => {
    const { stash, box } = await setup("Refactor the router");
    press("F2");
    expect(box.textContent).toBe("");
    expect(texts(stash)).toStrictEqual(["Refactor the router"]);
    press("F2");
    expect(box.textContent).toBe("Refactor the router");
    expect(texts(stash)).toStrictEqual([]);
  });

  it("brings an interrupted draft back once the next one is sent", async () => {
    const { stash, intents } = await setup("Long thought");
    press("F2");
    stash.add(held("Quick question"));
    // The quick question goes in, then out, as a prompt typed in between would.
    press("F2");
    stash.add(held("Later"));
    press("F3");
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("Later");
    });
    expect(intents).toStrictEqual(["steer:Quick question"]);
    expect(texts(stash)).toStrictEqual(["Long thought"]);
  });

  it("leaves keys to an input method", async () => {
    const { stash } = await setup("変換");
    press("F2", { isComposing: true });
    expect(texts(stash)).toStrictEqual([]);
  });
});
