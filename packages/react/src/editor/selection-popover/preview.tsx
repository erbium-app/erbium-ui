import type { Editor } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { useEditorInstance } from "#editor/context";
import { useSelectionPopover } from "#selection-popover/parts";

const attachPreview = (editor: Editor, host: HTMLElement) => {
  const key = new PluginKey("selectionPreview");
  editor.registerPlugin(
    new Plugin({
      key,
      props: {
        decorations: ({ doc, selection }) =>
          DecorationSet.create(doc, [
            Decoration.widget(selection.to, host, {
              side: -1,
              ignoreSelection: true,
            }),
          ]),
      },
    })
  );

  return () => {
    if (!editor.isDestroyed) {
      editor.unregisterPlugin(key);
    }
  };
};

// Keep the widget mounted across streamed updates. React owns its contents, so
// previewing another token never dispatches a transaction or enters undo history.
const EditorSelectionPreview = ({ children }: { children: ReactNode }) => {
  const editor = useEditorInstance();
  const { active } = useSelectionPopover();

  const host = useMemo(
    () =>
      active && editor && !editor.isDestroyed
        ? editor.view.dom.ownerDocument.createElement("span")
        : null,
    [active, editor]
  );

  useLayoutEffect(
    () =>
      editor && !editor.isDestroyed && host
        ? attachPreview(editor, host)
        : undefined,
    [host, editor]
  );

  return host ? createPortal(children, host) : null;
};

export { EditorSelectionPreview };
