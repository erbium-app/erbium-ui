import { showSuggestion } from "#editor/suggestion/commands";

import { useComposerSuggestions } from "./controls";
import { useComposerPicker } from "./draft-attachments";
import { composerShortcutChord, useComposerShortcut } from "./shortcut";
import type { ComposerShortcut } from "./shortcut";

/** Only offer tools backed by this draft's upload manager or suggestion sources. */
const useComposerTools = (fileShortcut: ComposerShortcut = "Mod+U") => {
  const { editor, disabled, dropzone } = useComposerPicker();
  const { sources } = useComposerSuggestions();
  const attach = dropzone?.open ?? null;

  useComposerShortcut(attach ? fileShortcut : null, () => {
    if (!attach || disabled) {
      return false;
    }

    attach();

    return true;
  });

  const suggest = (trigger: "/" | "@") => {
    if (editor && !disabled && sources[trigger]) {
      showSuggestion(editor, trigger);
    }
  };

  return {
    disabled,
    attach,
    fileChord: attach ? composerShortcutChord(fileShortcut) : null,
    commands: sources["/"]
      ? () => {
          suggest("/");
        }
      : null,
    context: sources["@"]
      ? () => {
          suggest("@");
        }
      : null,
  };
};

export { useComposerTools };
