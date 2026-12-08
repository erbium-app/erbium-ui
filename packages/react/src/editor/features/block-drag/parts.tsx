import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import { NodeSelection } from "@tiptap/pm/state";
import { createContext, use, useRef } from "react";
import type { ComponentProps, RefObject } from "react";

import { missingContext } from "../../../internal/dom";
import { useEditorInstance } from "../../context";

type NativeDragHandleProps = ComponentProps<typeof DragHandle>;

type HoveredBlock = Parameters<
  NonNullable<NativeDragHandleProps["onNodeChange"]>
>[0];

// The block under the pointer, kept in a ref so hovering does not re-render the handle.
const BlockHandleContext = createContext<
  RefObject<HoveredBlock | null> | undefined
>(undefined);

const leadingPosition = {
  ltr: { placement: "left-start" },
  rtl: { placement: "right-start" },
} as const;

type EditorBlockMenuHandleProps = Pick<
  NativeDragHandleProps,
  "children" | "className"
>;

/**
 * Tiptap's native drag handle at the leading edge of the hovered top-level block. Drag it to
 * reorder blocks. Put an `EditorBlockMenu.Root` inside to act on the hovered block.
 */
const EditorBlockMenuHandle = ({
  children,
  ...props
}: EditorBlockMenuHandleProps) => {
  const editor = useEditorInstance();
  const direction = useDirection();
  const hovered = useRef<HoveredBlock | null>(null);

  return editor && !editor.isDestroyed ? (
    <DragHandle
      {...props}
      computePositionConfig={leadingPosition[direction]}
      editor={editor}
      onNodeChange={(block) => {
        hovered.current = block.node ? block : null;
      }}
    >
      <BlockHandleContext value={hovered}>{children}</BlockHandleContext>
    </DragHandle>
  ) : null;
};

type EditorBlockMenuRootProps = Omit<Menu.Root.Props, "modal">;

/**
 * A Base UI menu for the block under the handle. Opening selects that block, so
 * `EditorBlockMenu.Item` items apply to it, and holds the handle in place until the menu closes.
 */
const EditorBlockMenuRoot = ({
  onOpenChange,
  ...props
}: EditorBlockMenuRootProps) => {
  const editor = useEditorInstance();
  const hovered = use(BlockHandleContext);

  if (hovered === undefined) {
    return missingContext("EditorBlockMenu.Root", "<EditorBlockMenu.Handle>");
  }

  return (
    <Menu.Root
      {...props}
      modal={false}
      onOpenChange={(open, details) => {
        onOpenChange?.(open, details);

        if (details.isCanceled) {
          return;
        }

        if (editor?.isEditable !== true || editor.isDestroyed) {
          details.cancel();

          return;
        }

        if (!open) {
          editor.commands.setMeta("lockDragHandle", false);

          return;
        }

        const block = hovered.current;

        if (
          block?.editor !== editor ||
          block.node === null ||
          editor.state.doc.nodeAt(block.pos) !== block.node
        ) {
          details.cancel();

          return;
        }

        const change = editor.chain().setMeta("lockDragHandle", true);

        if (block.node.isTextblock) {
          change.setTextSelection(block.pos + 1).run();
        } else if (NodeSelection.isSelectable(block.node)) {
          change.setNodeSelection(block.pos).run();
        } else {
          details.cancel();
        }
      }}
    />
  );
};

type EditorBlockMenuTriggerProps = Menu.Trigger.Props;

/** The grip. A click opens the block menu, and the same press can start a native drag. */
const EditorBlockMenuTrigger = ({
  onMouseDown,
  onPointerDown,
  ...props
}: EditorBlockMenuTriggerProps) => (
  <Menu.Trigger
    {...props}
    onMouseDown={(event) => {
      onMouseDown?.(event);
      event.preventBaseUIHandler();
    }}
    onPointerDown={(event) => {
      onPointerDown?.(event);
      event.preventBaseUIHandler();
    }}
  />
);

export { EditorBlockMenuHandle, EditorBlockMenuRoot, EditorBlockMenuTrigger };

export type {
  EditorBlockMenuHandleProps,
  EditorBlockMenuRootProps,
  EditorBlockMenuTriggerProps,
};
