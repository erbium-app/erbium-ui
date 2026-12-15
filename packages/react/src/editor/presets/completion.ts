import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { EditorView } from "@tiptap/pm/view";

interface EditorCompletionOptions {
  /** Return the literal suffix to insert. An empty prompt can suggest a whole follow-up. */
  complete: (request: {
    state: EditorState;
    signal: AbortSignal;
  }) => string | null | Promise<string | null>;
  acceptOnRightArrow?: boolean;
  onError?: (error: Error) => void;
}

class Hint {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}

const key = new PluginKey<string>("promptCompletion");

const eligible = (view: EditorView) => {
  const { empty, $from } = view.state.selection;

  if (!view.editable || !view.hasFocus() || view.composing || !empty) {
    return false;
  }

  return (
    $from.depth === 1 &&
    $from.parent.type.name === "paragraph" &&
    $from.parentOffset === $from.parent.content.size &&
    !$from.marks().some((mark) => mark.type.spec.code === true)
  );
};

const watch = (options: EditorCompletionOptions) => {
  let request: AbortController | undefined;
  let active = false;

  const load = async (view: EditorView, signal: AbortSignal) => {
    try {
      const suffix = await options.complete({ state: view.state, signal });

      if (
        suffix !== null &&
        suffix !== "" &&
        !signal.aborted &&
        eligible(view)
      ) {
        view.dispatch(view.state.tr.setMeta(key, new Hint(suffix)));
      }
    } catch (error) {
      if (!signal.aborted) {
        options.onError?.(
          error instanceof Error
            ? error
            : new Error("Completion failed", { cause: error })
        );
      }
    }
  };

  return {
    update(view: EditorView, previous: EditorState) {
      const next = eligible(view);

      if (
        next === active &&
        previous.doc === view.state.doc &&
        previous.selection.eq(view.state.selection)
      ) {
        return;
      }

      active = next;
      request?.abort();

      if (active) {
        request = new AbortController();
        void load(view, request.signal);
      }
    },
    destroy() {
      request?.abort();
    },
  };
};

const createCompletion = (options: EditorCompletionOptions) =>
  Extension.create({
    name: "promptCompletion",
    priority: 1090,
    addProseMirrorPlugins() {
      return [
        new Plugin<string>({
          key,
          state: {
            init: () => "",
            apply(tr, previous) {
              if (
                tr.docChanged ||
                tr.selectionSet ||
                tr.getMeta("blur") !== undefined
              ) {
                return "";
              }

              const value: unknown = tr.getMeta(key);

              return value instanceof Hint ? value.text : previous;
            },
          },
          view: () => watch(options),
          props: {
            decorations(state) {
              const suffix = key.getState(state) ?? "";

              if (!suffix) {
                return null;
              }

              return DecorationSet.create(state.doc, [
                Decoration.widget(
                  state.selection.from,
                  (view) => {
                    const span = view.dom.ownerDocument.createElement("span");
                    span.dataset.editorCompletion = "";
                    span.setAttribute("aria-hidden", "true");
                    span.textContent = suffix;

                    return span;
                  },
                  { key: suffix, side: 1 }
                ),
              ]);
            },
            handleKeyDown(view, event) {
              const suffix = key.getState(view.state) ?? "";

              if (event.isComposing || !suffix || !eligible(view)) {
                return false;
              }

              if (
                event.shiftKey ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey
              ) {
                return false;
              }

              if (event.key === "Escape") {
                view.dispatch(view.state.tr.setMeta(key, new Hint("")));

                return true;
              }

              if (
                event.key !== "Tab" &&
                !(
                  options.acceptOnRightArrow === true &&
                  event.key === "ArrowRight"
                )
              ) {
                return false;
              }

              if (!event.repeat) {
                view.dispatch(
                  view.state.tr.insertText(suffix).scrollIntoView()
                );
              }

              return true;
            },
          },
        }),
      ];
    },
  });

export { createCompletion };

export type { EditorCompletionOptions };
