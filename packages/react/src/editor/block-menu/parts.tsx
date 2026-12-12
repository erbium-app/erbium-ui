import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import { NodeSelection } from "@tiptap/pm/state";
import { createContext, use, useRef } from "react";
import type { ComponentProps, RefObject } from "react";

import { useEditorInstance } from "#editor/context";
import { isEditorEditable, runEditorCommand } from "#editor/core";
import type { EditorCommand } from "#editor/core";
import { useEditorCommand } from "#editor/use-editor-command";
import { missingContext } from "#internal/dom";

import { selectBlock } from "./selection";

type NativeDragHandleProps = ComponentProps<typeof DragHandle>;

type HoveredBlock = Parameters<
  NonNullable<NativeDragHandleProps["onNodeChange"]>
>[0];

// The block under the pointer, kept in a ref so hovering does not re-render the handle.
const BlockHandleContext = createContext<
  RefObject<HoveredBlock | null> | undefined
>(undefined);

// Centered on the reference, which is the hovered block's first line.
const leadingPosition = {
  ltr: { placement: "left" },
  rtl: { placement: "right" },
} as const;

/**
 * The first line of the hovered block, so the handle centers on its text whatever the block's
 * size or line height. A block without text, such as a divider, centers on the whole block.
 */
const firstLineOf = (block: HoveredBlock) => {
  const { editor, node, pos } = block;
  const dom = editor.view.nodeDOM(pos);

  if (node === null || !(dom instanceof HTMLElement)) {
    return null;
  }

  let textPos = node.isTextblock ? pos + 1 : -1;

  if (textPos === -1) {
    node.descendants((child, offset) => {
      if (textPos === -1 && child.isTextblock) {
        textPos = pos + offset + 2;
      }

      return textPos === -1;
    });
  }

  const bounds = dom.getBoundingClientRect();

  if (textPos === -1) {
    return bounds;
  }

  try {
    const line = editor.view.coordsAtPos(textPos);

    return new DOMRect(
      bounds.left,
      line.top,
      bounds.width,
      line.bottom - line.top
    );
  } catch {
    return bounds;
  }
};

type EditorBlockMenuHandleProps = Pick<
  NativeDragHandleProps,
  "children" | "className"
>;

/**
 * Tiptap's native drag handle at the leading edge of the hovered top-level block, centered on
 * its first line. Drag it to reorder blocks. Put an `EditorBlockMenu.Root` inside to act on the
 * hovered block.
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
      getReferencedVirtualElement={() => {
        const block = hovered.current;
        const line = block ? firstLineOf(block) : null;

        return line ? { getBoundingClientRect: () => line } : null;
      }}
      onNodeChange={(block) => {
        hovered.current = block.node ? block : null;
      }}
    >
      <BlockHandleContext value={hovered}>{children}</BlockHandleContext>
    </DragHandle>
  ) : null;
};

type EditorBlockMenuRootProps = Omit<Menu.Root.Props, "modal"> & {
  selectBlocks?: boolean;
};

/**
 * A Base UI menu for the block under the handle. Opening selects that block, so
 * `EditorBlockMenu.Item` items apply to it, and holds the handle in place until the menu closes.
 */
const EditorBlockMenuRoot = ({
  selectBlocks = false,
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

        if (!isEditorEditable(editor)) {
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

        if (selectBlocks) {
          const extend = "shiftKey" in details.event && details.event.shiftKey;

          change.command(({ tr }) => selectBlock(tr, block.pos, extend)).run();
        } else if (block.node.isTextblock) {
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

interface EditorBlockMenuItemProps extends Menu.Item.Props {
  /** The command the item runs, such as `editorCommands.duplicateBlock`. */
  command: EditorCommand;
}

/**
 * A Base UI menu item that runs a command on the selection, which the block menu sets to the
 * hovered block. Disabled while the command cannot run. Choosing it returns focus to the text.
 */
const EditorBlockMenuItem = ({
  command,
  disabled,
  onClick,
  ...props
}: EditorBlockMenuItemProps) => {
  const { editor, enabled } = useEditorCommand(command);
  const blocked = disabled === true || !enabled;

  return (
    <Menu.Item
      {...props}
      disabled={blocked}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented && !blocked) {
          runEditorCommand(editor, command);
        }
      }}
    />
  );
};

export {
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuRoot,
  EditorBlockMenuTrigger,
};

export type {
  EditorBlockMenuHandleProps,
  EditorBlockMenuItemProps,
  EditorBlockMenuRootProps,
  EditorBlockMenuTriggerProps,
};
