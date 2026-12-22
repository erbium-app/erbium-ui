import { useComposerKeys } from "@erbium-ui/react/composer";
import { matchesKeyboardEvent } from "@tanstack/react-hotkeys";
import type { RegisterableHotkeyChord } from "@tanstack/react-hotkeys";

/** The keys of a composer action. `null` turns it off, and a list gives it several. */
type ComposerShortcut =
  | RegisterableHotkeyChord
  | readonly RegisterableHotkeyChord[]
  | null;

const isList = (
  shortcut: ComposerShortcut
): shortcut is readonly RegisterableHotkeyChord[] => Array.isArray(shortcut);

const chordsOf = (shortcut: ComposerShortcut) => {
  if (shortcut === null) {
    return [];
  }

  return isList(shortcut) ? shortcut : [shortcut];
};

/** The first of a shortcut's keys, to show beside its action. */
const mainChord = (
  shortcut: ComposerShortcut
): RegisterableHotkeyChord | null => chordsOf(shortcut)[0] ?? null;

/**
 * Runs an action of the composer from the draft. Return `false` to leave the key to the text,
 * such as an arrow with nothing to do.
 */
const useComposerShortcut = (
  shortcut: ComposerShortcut,
  run: () => boolean
) => {
  useComposerKeys((event) => {
    if (
      !chordsOf(shortcut).some((chord) => matchesKeyboardEvent(event, chord))
    ) {
      return false;
    }

    // A held chord acts once and stays away from the browser; a held arrow moves the caret.
    return event.repeat ? event.metaKey || event.ctrlKey : run();
  });
};

export { mainChord, useComposerShortcut };

export type { ComposerShortcut };
