import { useDirection } from "@base-ui/react/direction-provider";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { ComponentProps } from "react";

import { useEditorInstance } from "../../context";

type EditorBlockDragHandleProps = Pick<
  ComponentProps<typeof DragHandle>,
  "children" | "className"
>;

const leadingPosition = {
  ltr: { placement: "left-start" },
  rtl: { placement: "right-start" },
} as const;

const EditorBlockDragHandle = (props: EditorBlockDragHandleProps) => {
  const editor = useEditorInstance();
  const direction = useDirection();

  return editor && !editor.isDestroyed ? (
    <DragHandle
      {...props}
      editor={editor}
      computePositionConfig={leadingPosition[direction]}
      onElementDragEnd={() => {
        // Refresh native contenteditable focus after the browser finishes the drop.
        requestAnimationFrame(() => {
          if (!editor.isDestroyed && editor.isEditable) {
            // oxlint-disable-next-line github/no-blur -- Refocus the same editing host to repaint after native drag.
            editor.view.dom.blur();
            editor.view.focus();
          }
        });
      }}
    />
  ) : null;
};

export { EditorBlockDragHandle };

export type { EditorBlockDragHandleProps };
