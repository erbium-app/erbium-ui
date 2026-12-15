import type { Editor, Range } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import { Suggestion } from "@tiptap/suggestion";
import type { SuggestionProps } from "@tiptap/suggestion";

import { isEditorEditable } from "#editor/core";

import { applyChoice, canChoose } from "./commands";
import { searchSource, matchTrigger, nextEnabled, sourceFor } from "./source";
import type {
  EditorSuggestionItem as Item,
  EditorSuggestionSources,
} from "./source";

type SuggestionStatus = "loading" | "empty" | "error" | "ready" | "pending";

interface Popup {
  host: HTMLElement;
  items: Item[];
  active: number;
  status: SuggestionStatus;
  choose: (index: number) => void;
}

type Match = SuggestionProps<Item, Item>;

interface Options {
  id: string;
  scopeKey: string;
  sources: () => EditorSuggestionSources;
  contains: (label: string, query: string) => boolean;
  setPopup: (popup: Popup | null) => void;
  hideEmpty: boolean;
}

const registerSuggestions = (editor: Editor, options: Options) => {
  const { id, scopeKey, sources, contains, setPopup, hideEmpty } = options;

  const key = new PluginKey<{ active: boolean; range: Range; text: string }>(
    "erbiumSuggestions"
  );

  const editable = editor.view.dom;
  const host = editable.ownerDocument.createElement("div");
  const controls = "aria-controls";
  const descendant = "aria-activedescendant";

  const initial = [controls, descendant].map(
    (name) => [name, editable.getAttribute(name)] as const
  );

  let current: Match | null = null;
  let active = -1;
  let failed = false;
  let pending = false;
  let unmount: (() => void) | null = null;

  const hide = () => {
    for (const [name, value] of initial) {
      if (value === null) {
        editable.removeAttribute(name);
      } else {
        editable.setAttribute(name, value);
      }
    }

    setPopup(null);
  };

  const close = () => {
    unmount?.();
    unmount = null;
    current = null;
    active = -1;
    pending = false;
    hide();
  };

  const isLive = (match: Match) => {
    const state = key.getState(editor.state);

    if (
      current !== match ||
      !isEditorEditable(editor) ||
      state?.active !== true
    ) {
      return false;
    }

    return (
      state.range.from === match.range.from &&
      state.range.to === match.range.to &&
      state.text === match.text
    );
  };

  const choose = (match: Match, index: number) => {
    const item = match.items[index];

    if (item && item.disabled !== true && !pending && isLive(match)) {
      match.command(item);
    }
  };

  const publish = () => {
    const match = current;

    if (!match || (hideEmpty && !match.items.length)) {
      hide();

      return;
    }

    editable.setAttribute(controls, id);

    if (active < 0) {
      editable.removeAttribute(descendant);
    } else {
      editable.setAttribute(descendant, `${id}-${active}`);
    }

    let status: Popup["status"] = match.items.length ? "ready" : "empty";

    if (match.loading) {
      status = "loading";
    }

    if (failed) {
      status = "error";
    }

    if (pending) {
      status = "pending";
    }

    setPopup({
      host,
      active,
      status,
      items: match.items,
      choose: (index) => {
        choose(match, index);
      },
    });
  };

  const update = (match: Match) => {
    current = match;
    pending = false;
    failed = false;
    active = nextEnabled(match.items, -1, 1);
    publish();
  };

  const runAction = async (
    match: Match,
    action: () => boolean | Promise<boolean>
  ) => {
    pending = true;
    publish();

    try {
      const accepted = await action();

      if (isLive(match) && accepted) {
        editor.commands.deleteRange(match.range);
      }
    } catch {
      if (isLive(match)) {
        failed = true;
      }
    } finally {
      if (current === match) {
        pending = false;
        publish();
      }
    }
  };

  const plugin = Suggestion<Item, Item>({
    editor,
    pluginKey: key,
    findSuggestionMatch: (config) => matchTrigger(sources(), config),
    dismissOnOutsideClick: true,
    // Editor.Content can scroll and clip. Mount beside the panel in its
    // overlay layer so modal isolation still includes the listbox.
    container:
      editable.closest<HTMLElement>("[data-base-ui-portal], dialog[open]") ??
      editable.ownerDocument.body,
    allow: ({ state }) =>
      state.selection.$from.parent.type.spec.code !== true &&
      !editor.isActive("code"),
    items: async ({ query, signal }) => {
      const match = key.getState(editor.state);

      if (match?.active !== true || !isEditorEditable(editor)) {
        return [];
      }

      const source = sourceFor(sources(), match.text);

      if (!source) {
        return [];
      }

      try {
        const results = await searchSource(
          source,
          { scopeKey, query, signal },
          contains
        );

        if (signal.aborted || !isEditorEditable(editor)) {
          return [];
        }

        return results.filter(
          (item) =>
            !("command" in item) || canChoose(editor, match.range, item.command)
        );
      } catch {
        if (!signal.aborted) {
          failed = true;
        }

        return [];
      }
    },
    command: ({ props: item, range }) => {
      const match = current;

      if (!match || !isLive(match)) {
        return;
      }

      if ("command" in item) {
        applyChoice(editor, range, item.command);
      } else if ("text" in item) {
        editor.view.dispatch(
          editor.state.tr
            .insertText(item.text, range.from, range.to)
            .setMeta(key, { exit: true })
        );
      } else {
        void runAction(match, item.action);
      }
    },
    render: () => ({
      onStart: (match) => {
        // The portal no longer inherits the editor's local language and direction.
        for (const attribute of ["dir", "lang"]) {
          const value = editable
            .closest(`[${attribute}]`)
            ?.getAttribute(attribute);

          if (value === undefined || value === null) {
            host.removeAttribute(attribute);
          } else {
            host.setAttribute(attribute, value);
          }
        }

        unmount = match.mount(host);
        update(match);
      },
      onUpdate: (match) => {
        if (match.loading) {
          update(match);

          return;
        }

        current = match;
        active = nextEnabled(match.items, -1, 1);
        publish();
      },
      onExit: close,
      onKeyDown: ({ event, view }) => {
        if (event.isComposing || view.composing || !current) {
          return false;
        }

        if (hideEmpty && !current.items.length && !current.loading) {
          return false;
        }

        const modified =
          event.shiftKey || event.altKey || event.ctrlKey || event.metaKey;

        const acceptTab = event.key === "Tab" && !modified && active >= 0;

        if (event.key === "Enter" || acceptTab) {
          if (!event.repeat) {
            choose(current, active);
          }

          return true;
        }

        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
          return false;
        }

        active = nextEnabled(
          current.items,
          active,
          event.key === "ArrowDown" ? 1 : -1
        );
        publish();

        return true;
      },
    }),
  });

  editor.registerPlugin(plugin, (next, plugins) => [next, ...plugins]);

  return () => {
    close();

    if (!editor.isDestroyed) {
      editor.unregisterPlugin(key);
    }
  };
};

export { registerSuggestions };

export type { Popup };
