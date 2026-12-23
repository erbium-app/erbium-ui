import { useComposerStash } from "@erbium-ui/react/composer";
import type { ComposerStash as Stash } from "@erbium-ui/react/composer";

import { useComposerShortcut } from "#lib/use-composer-shortcut";
import type { ComposerShortcut } from "#lib/use-composer-shortcut";

/*
 * Control+S saves the page everywhere but on a Mac, where Option+S types a letter in some
 * languages. Each platform gets the one its browsers leave free.
 */
const stashShortcut: ComposerShortcut = { mac: "Control+S", other: "Alt+S" };

interface ComposerStashProps {
  stash: Stash;
  /**
   * Sets the draft aside, or brings back the one set aside. Control+S on a Mac and Alt+S
   * elsewhere by default.
   */
  shortcut?: ComposerShortcut;
  /** Announced to screen readers when a draft is set aside. */
  label?: string;
}

/**
 * Lets the reader set the draft aside from the keyboard to write something else first. It shows
 * nothing; render it anywhere in the root.
 */
const ComposerStash = ({
  stash,
  shortcut = stashShortcut,
  label = "Prompt stashed",
}: ComposerStashProps) => {
  const { stashed, toggle } = useComposerStash(stash);

  useComposerShortcut(shortcut, () => {
    toggle();

    // Never the browser's, even with nothing to set aside.
    return true;
  });

  return <output className="sr-only">{stashed && label}</output>;
};

export { ComposerStash };

export type { ComposerStashProps };
