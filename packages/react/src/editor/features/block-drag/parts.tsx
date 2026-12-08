import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import { useRef } from "react";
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

type NativeBlockDragHandleProps = EditorBlockDragHandleProps &
  Pick<ComponentProps<typeof DragHandle>, "onNodeChange">;

const NativeBlockDragHandle = (props: NativeBlockDragHandleProps) => {
  const editor = useEditorInstance();
  const direction = useDirection();

  return editor && !editor.isDestroyed ? (
    <DragHandle
      {...props}
      editor={editor}
      computePositionConfig={leadingPosition[direction]}
    />
  ) : null;
};

const EditorBlockDragHandle = (props: EditorBlockDragHandleProps) => (
  <NativeBlockDragHandle {...props} />
);

interface EditorBlockDragMenuProps extends EditorBlockDragHandleProps {
  trigger: Menu.Trigger.Props;
}

type HoveredBlock = Parameters<
  NonNullable<NativeBlockDragHandleProps["onNodeChange"]>
>[0];

const EditorBlockDragMenu = ({
  children,
  trigger,
  ...props
}: EditorBlockDragMenuProps) => {
  const editor = useEditorInstance();
  const hovered = useRef<HoveredBlock | null>(null);

  return (
    <Menu.Root
      modal={false}
      onOpenChange={(open, details) => {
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
          block.node?.isTextblock !== true ||
          editor.state.doc.nodeAt(block.pos) !== block.node
        ) {
          details.cancel();

          return;
        }

        editor
          .chain()
          .setMeta("lockDragHandle", true)
          .setTextSelection(block.pos + 1)
          .run();
      }}
    >
      <NativeBlockDragHandle
        {...props}
        onNodeChange={(block) => {
          hovered.current = block.node ? block : null;
        }}
      >
        <Menu.Trigger
          {...trigger}
          onPointerDown={(event) => {
            trigger.onPointerDown?.(event);
            event.preventBaseUIHandler();
          }}
          onMouseDown={(event) => {
            trigger.onMouseDown?.(event);
            // Open on click so the same press can start a native drag.
            event.preventBaseUIHandler();
          }}
        />
      </NativeBlockDragHandle>
      {children}
    </Menu.Root>
  );
};

export { EditorBlockDragHandle, EditorBlockDragMenu };

export type { EditorBlockDragHandleProps, EditorBlockDragMenuProps };
