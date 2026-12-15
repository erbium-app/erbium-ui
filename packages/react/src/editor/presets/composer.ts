import { Extension } from "@tiptap/core";
import type { Editor, Extensions } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";

import type { EditorClipboardOptions } from "#editor/markdown/clipboard";
import { createMarkdownClipboard } from "#editor/markdown/clipboard";
import { blockStarterKit, createBlockSchema } from "#editor/schema/block";
import type { blockTaskItem } from "#editor/schema/block";

import { createCompletion } from "./completion";
import type { EditorCompletionOptions } from "./completion";

interface ComposerPresetOptions {
  completion?: EditorCompletionOptions;
  submitOn?: "enter" | "mod-enter";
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

              if (
                (event.metaKey || event.ctrlKey) !==
                  (submitOn === "mod-enter") ||
                (event.metaKey && event.ctrlKey)
              ) {
                return false;
              }

              if (
                submitOn !== "mod-enter" &&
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
