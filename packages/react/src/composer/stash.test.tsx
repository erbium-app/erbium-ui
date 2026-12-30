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
import type { ComposerHeldDraft, ComposerStash } from "./index";

const draftOf = (text: string) =>
  createComposerDraft({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  });

const held = (text: string): ComposerHeldDraft => ({
  draft: draftOf(text),
  uploads: [],
});

const stashed = (stash: ComposerStash) =>
  stash.getSnapshot()?.draft.document ?? null;

describe(createComposerStash, () => {
  it("reads storage when it is first shown, and writes every change", () => {
    const read = vi.fn<() => ComposerHeldDraft>(() => held("old"));
    const write = vi.fn<(held: ComposerHeldDraft | null) => void>();
    const stash = createComposerStash({ read, write });

    expect(read).not.toHaveBeenCalled();

    stash.subscribe(() => {});
    stash.subscribe(() => {});

    expect(read).toHaveBeenCalledOnce();
    expect(stashed(stash)).toStrictEqual(draftOf("old").document);

    stash.set(held("new"));

    expect(write).toHaveBeenLastCalledWith(held("new"));

    stash.set(null);

    expect(write).toHaveBeenLastCalledWith(null);
  });
});

const Keys = ({ stash }: { stash: ComposerStash }) => {
  const { toggle } = useComposerStash(stash);
  const { submit } = useComposerActions();

  useComposerKeys((event) => {
    if (event.key === "F2") {
      return toggle();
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
  const write = vi.fn<ComposerStash["set"]>();
  const stash = createComposerStash({ write });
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

  return { stash, intents, box, write };
};

const press = (key: string, options: KeyboardEventInit = {}) => {
  act(() => {
    fireEvent.keyDown(screen.getByRole("textbox"), { key, ...options });
  });
};

describe(useComposerStash, () => {
  it("reports restores separately from storing or discarding a draft", async () => {
    const { stash, write } = await setup("First");
    press("F2");

    expect(write).toHaveBeenLastCalledWith(stash.getSnapshot());

    press("F2");

    expect(write).toHaveBeenLastCalledWith(null, "restore");

    press("F2");
    act(() => {
      stash.set(null);
    });

    expect(write).toHaveBeenLastCalledWith(null);
  });

  it("sets the draft aside and brings it back with the same key", async () => {
    const { stash, box } = await setup("Refactor the router");
    press("F2");

    expect(box.textContent).toBe("");
    expect(stashed(stash)).toMatchObject(
      draftOf("Refactor the router").document
    );

    press("F2");

    expect(box.textContent).toBe("Refactor the router");
    expect(stashed(stash)).toBeNull();
  });

  it("holds one draft, which changes places with unsent text", async () => {
    const { stash, box } = await setup("Second");
    act(() => {
      stash.set(held("First"));
    });
    press("F2");

    expect(box.textContent).toBe("First");
    expect(stashed(stash)).toMatchObject(draftOf("Second").document);
  });

  it("starts Undo afresh, so a draft is never in both places", async () => {
    const { stash, box } = await setup("Only one of me");

    const undo = () => {
      press("z", { ctrlKey: true, code: "KeyZ" });
    };

    press("F2");
    undo();

    expect(box.textContent).toBe("");
    expect(stashed(stash)).not.toBeNull();

    press("F2");
    undo();

    // Nor in neither: Undo cannot empty the box of a draft that left the stash.
    expect(box.textContent).toBe("Only one of me");
    expect(stashed(stash)).toBeNull();
  });

  it("brings the draft back once the next one is sent", async () => {
    const { stash, intents, box } = await setup("Quick question");
    act(() => {
      stash.set(held("Long thought"));
    });
    press("F3");
    await waitFor(() => {
      expect(screen.getByRole("textbox")).not.toBe(box);
      expect(screen.getByRole("textbox").textContent).toBe("Long thought");
    });

    expect(intents).toStrictEqual(["steer:Quick question"]);
    expect(stashed(stash)).toBeNull();
  });

  it("leaves keys to an input method", async () => {
    const { stash } = await setup("変換");
    press("F2", { isComposing: true });

    expect(stashed(stash)).toBeNull();
  });
});
