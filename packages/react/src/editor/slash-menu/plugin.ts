import type { Editor, Range } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import { Suggestion } from "@tiptap/suggestion";
import type { SuggestionProps } from "@tiptap/suggestion";

import { isEditorEditable } from "#editor/core";
import type { EditorCommand } from "#editor/core";

interface EditorSlashItem {
  /** The command that turns the current block into this one, such as `editorCommands.heading1`. */
  command: EditorCommand;
  label: string;
  keywords?: readonly string[];
}

interface SlashPopup {
  host: HTMLElement;
  items: EditorSlashItem[];
  active: number;
  choose: (index: number) => void;
}

type SlashSuggestion = SuggestionProps<EditorSlashItem, EditorSlashItem>;

const matchesItem = ({ label, keywords }: EditorSlashItem, query: string) => {
  const search = query.trim().toLowerCase();

  return [label, ...(keywords ?? [])].some((text) =>
    text.toLowerCase().includes(search)
  );
};

// A can() chain normally skips deleteRange. Apply the deletion only to its
// temporary transaction so that commands see the actual insertion point.
const canChoose = (editor: Editor, range: Range, command: EditorCommand) => {
  const preview = editor
    .can()
    .chain()
    .command(({ tr }) => {
      tr.delete(range.from, range.to);

      return true;
    });

  return command.apply(preview, editor).run();
};

// Tiptap dispatches a chain even if one of its commands returned false.
// Run the nested chain on the shared transaction, then commit only on success.
const applyChoice = (editor: Editor, range: Range, command: EditorCommand) => {
  const pending = editor.chain();
  let applied = false;

  pending.command(({ chain }) => {
    applied = command.apply(chain().deleteRange(range), editor).run();

    return applied;
  });

  if (applied) {
    pending.focus().run();
  }
};

const registerSlashMenu = (
  editor: Editor,
  getItems: () => readonly EditorSlashItem[],
  id: string,
  setPopup: (popup: SlashPopup | null) => void
) => {
  const pluginKey = new PluginKey<{ active: boolean; range: Range }>(
    "erbiumSlashMenu"
  );

  const editable = editor.view.dom;
  const host = editable.ownerDocument.createElement("div");
  const controls = "aria-controls";
  const activeDescendant = "aria-activedescendant";

  const initialAttributes = [controls, activeDescendant].map(
    (name) => [name, editable.getAttribute(name)] as const
  );

  const restoreAttributes = () => {
    for (const [name, value] of initialAttributes) {
      if (value === null) {
        editable.removeAttribute(name);
      } else {
        editable.setAttribute(name, value);
      }
    }
  };

  let suggestion: SlashSuggestion | null = null;
  let active = 0;
  let unmount: (() => void) | null = null;

  const choose = (index: number) => {
    const item = suggestion?.items[index];

    if (item && suggestion) {
      suggestion.command(item);
    }
  };

  const publish = () => {
    if (!suggestion || suggestion.items.length === 0) {
      setPopup(null);
      restoreAttributes();

      return;
    }

    editable.setAttribute(controls, id);
    editable.setAttribute(activeDescendant, `${id}-${active}`);
    setPopup({ items: suggestion.items, host, active, choose });
  };

  const close = () => {
    unmount?.();
    unmount = null;
    suggestion = null;
    active = 0;

    restoreAttributes();
    setPopup(null);
  };

  const plugin = Suggestion<EditorSlashItem, EditorSlashItem>({
    editor,
    pluginKey,
    char: "/",
    allowSpaces: true,
    dismissOnOutsideClick: true,
    container: editable.parentElement ?? undefined,
    allow: ({ state }) =>
      state.selection.$from.parent.type.spec.code !== true &&
      !editor.isActive("code"),
    items: ({ query }) => {
      const match = pluginKey.getState(editor.state);

      if (match?.active !== true || !isEditorEditable(editor)) {
        return [];
      }

      return getItems().filter(
        (item) =>
          matchesItem(item, query) &&
          canChoose(editor, match.range, item.command)
      );
    },
    command: ({ range, props: item }) => {
      const match = pluginKey.getState(editor.state);

      if (
        match?.active === true &&
        match.range.from === range.from &&
        match.range.to === range.to &&
        isEditorEditable(editor)
      ) {
        applyChoice(editor, range, item.command);
      }
    },
    render: () => ({
      onStart: (next) => {
        suggestion = next;
        unmount = next.mount(host);
        publish();
      },
      onUpdate: (next) => {
        if (suggestion?.query !== next.query) {
          active = 0;
        }

        suggestion = next;
        active = Math.min(active, Math.max(0, next.items.length - 1));
        publish();
      },
      onExit: close,
      onKeyDown: ({ event, view }) => {
        if (event.isComposing || view.composing) {
          return false;
        }

        const count = suggestion?.items.length ?? 0;

        if (count === 0) {
          return false;
        }

        if (event.key === "Enter") {
          choose(active);

          return true;
        }

        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
          return false;
        }

        const step = event.key === "ArrowDown" ? 1 : -1;
        active = (active + count + step) % count;
        publish();

        return true;
      },
    }),
  });

  // Suggestion must handle Enter and the arrow keys before default keymaps.
  editor.registerPlugin(plugin, (next, plugins) => [next, ...plugins]);

  return () => {
    close();

    if (!editor.isDestroyed) {
      editor.unregisterPlugin(pluginKey);
    }
  };
};

export { registerSlashMenu };

export type { EditorSlashItem, SlashPopup };
