import { Extension } from "@tiptap/core";
import type { Editor, Extensions } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";

import type { EditorClipboardOptions } from "#editor/markdown/clipboard";
import { createMarkdownClipboard } from "#editor/markdown/clipboard";
import { blockStarterKit, createBlockSchema } from "#editor/schema/block";
import type { blockTaskItem } from "#editor/schema/block";
import { isTouchOnly } from "#internal/pointer";
import { resolveStateProp } from "#internal/resolve";
import type { StateProp } from "#internal/resolve";

import { createCompletion } from "./completion";
import type { EditorCompletionOptions } from "./completion";

type SubmitShortcut = "enter" | "mod-enter";

interface ComposerPresetOptions {
  completion?: EditorCompletionOptions;
  /**
   * The keys that request submission, or a function of the editor that is read on each press, to
   * follow a preference. Where touch is the only pointer, as on a phone, the return key always
   * inserts a line, and Mod+Enter submits.
   */
  submitOn?: StateProp<SubmitShortcut | undefined, Editor>;
  clipboard?: EditorClipboardOptions;
  extensions?: Extensions;
  taskItem?: typeof blockTaskItem;
  /** The configured Enter shortcut requests submission after active suggestions handle the key. */
  onSubmit?: (editor: Editor) => void;
}

const submitKey = (
  submit: (editor: Editor) => void,
  submitOn: ComposerPresetOptions["submitOn"]
) =>
  Extension.create({
    name: "promptSubmit",
    priority: 1100,
    addProseMirrorPlugins() {
      const { editor } = this;

      return [
        new Plugin({
          props: {
            handleKeyDown(view, event) {
              if (event.key !== "Enter" || !editor.isEditable) {
                return false;
              }

              if (event.shiftKey || event.altKey) {
                return false;
              }

              const modified =
                resolveStateProp(submitOn, editor) === "mod-enter" ||
                isTouchOnly(view.dom.ownerDocument.defaultView);

              if (
                (event.metaKey || event.ctrlKey) !== modified ||
                (event.metaKey && event.ctrlKey)
              ) {
                return false;
              }

              if (
                !modified &&
                editor.state.selection.$from.parent.type.spec.code === true
              ) {
                return false;
              }

              if (view.composing || event.isComposing) {
                return false;
              }

              if (!event.repeat) {
                submit(editor);
              }

              return true;
            },
          },
        }),
      ];
    },
  });

/** Markdown prompts share the page dialect without its React views or drop cursor. */
const createComposerExtensions = (
  options: ComposerPresetOptions | Extensions = {}
): Extensions => {
  const {
    clipboard,
    completion,
    submitOn,
    extensions = [],
    taskItem,
    onSubmit,
  }: ComposerPresetOptions = Array.isArray(options)
    ? { extensions: options }
    : options;

  return [
    ...createBlockSchema(blockStarterKit.configure({ undoRedo: {} }), taskItem),
    createMarkdownClipboard(clipboard, extensions),
    ...(completion ? [createCompletion(completion)] : []),
    ...(onSubmit ? [submitKey(onSubmit, submitOn)] : []),
    ...extensions,
  ];
};

export { createComposerExtensions };

export type { ComposerPresetOptions };

export type { EditorCompletionOptions } from "./completion";
