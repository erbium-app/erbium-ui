import type { Editor } from "@tiptap/core";
import { Selection } from "@tiptap/pm/state";
import { useEffect } from "react";

import { useEditorInstance } from "#editor/context";
import { isEditorEditable } from "#editor/core";

/** The page's composers that take typing, the last one used at the end. */
let composers: readonly Editor[] = [];

const isAvailable = (editor: Editor) =>
  isEditorEditable(editor) &&
  editor.view.dom.isConnected &&
  editor.view.dom.closest("[inert], [aria-hidden='true']") === null;

// Space scrolls the page, and a modifier or an input method makes the key something else.
const isPrintable = (event: KeyboardEvent) => {
  const plain = !(event.ctrlKey || event.metaKey || event.altKey);

  return (
    plain && !event.isComposing && event.key !== " " && /^.$/u.test(event.key)
  );
};

/** Whether focus is on nothing that could want the key: the page itself, or an area that scrolls. */
const isIdle = ({ activeElement, body }: Document) =>
  activeElement === null ||
  activeElement === body ||
  activeElement.matches("main, [role='region'], [role='log']");

const takeTyping = (event: KeyboardEvent) => {
  const editor = composers.findLast(isAvailable);

  if (
    !editor ||
    event.defaultPrevented ||
    !isPrintable(event) ||
    !isIdle(editor.view.dom.ownerDocument)
  ) {
    return;
  }

  const { state, view } = editor;
  view.dispatch(state.tr.setSelection(Selection.atEnd(state.doc)));
  // Focused before the browser inserts the key, so the character lands in the draft by itself.
  view.focus();
};

const join = (editor: Editor) => {
  const use = () => {
    composers = [...composers.filter((item) => item !== editor), editor];
  };

  if (composers.length === 0) {
    // After the document's own listeners, so a page shortcut has its say first.
    addEventListener("keydown", takeTyping);
  }

  // One that mounts beside a composer in use waits for its turn.
  composers = [editor, ...composers];
  editor.on("focus", use);

  return () => {
    editor.off("focus", use);
    composers = composers.filter((item) => item !== editor);

    if (composers.length === 0) {
      removeEventListener("keydown", takeTyping);
    }
  };
};

/**
 * Focuses the draft when the reader starts typing anywhere on the page. Fields, buttons, menus
 * and dialogs keep their keys, and so does a shortcut that prevents the key's default. With
 * several composers on the page, the last one used takes it. Turn it off with the app's setting
 * for single-character shortcuts.
 */
const useComposerTypingFocus = (enabled = true) => {
  const editor = useEditorInstance();

  useEffect(
    () => (editor && enabled ? join(editor) : undefined),
    [editor, enabled]
  );
};

export { useComposerTypingFocus };
