import { detectPlatform, matchesKeyboardEvent } from "@tanstack/react-hotkeys";
import type { RegisterableHotkeyChord } from "@tanstack/react-hotkeys";

import { useComposerKeys } from "./keys";

type Chords = RegisterableHotkeyChord | readonly RegisterableHotkeyChord[];

/** Keys that differ on a Mac, for a shortcut that another platform's browsers take. */
interface PlatformChords {
  mac: Chords;
  other: Chords;
}

/** The keys of a composer action. `null` turns it off, and a list gives it several. */
type ComposerShortcut = Chords | PlatformChords | null;

const isList = (
  chords: Chords | PlatformChords
): chords is readonly RegisterableHotkeyChord[] => Array.isArray(chords);

const isByPlatform = (
  shortcut: Chords | PlatformChords
): shortcut is PlatformChords =>
  typeof shortcut === "object" && "other" in shortcut;

const chordsOf = (
  shortcut: ComposerShortcut
): readonly RegisterableHotkeyChord[] => {
  if (shortcut === null) {
    return [];
  }

  if (isByPlatform(shortcut)) {
    return chordsOf(detectPlatform() === "mac" ? shortcut.mac : shortcut.other);
  }

  return isList(shortcut) ? shortcut : [shortcut];
};

/** The first of a shortcut's keys, to show beside its action. */
const composerShortcutChord = (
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
    return event.repeat
      ? event.metaKey || event.ctrlKey || event.altKey
      : run();
  });
};

export { composerShortcutChord, useComposerShortcut };

export type { ComposerShortcut };
