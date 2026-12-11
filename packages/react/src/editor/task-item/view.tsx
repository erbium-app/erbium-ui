import { Checkbox } from "@base-ui/react/checkbox";
import type { TaskItemOptions } from "@tiptap/extension-list";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditorState,
} from "@tiptap/react";
import type { ReactNodeViewProps } from "@tiptap/react";
import type { ComponentType } from "react";

import { blockTaskItem } from "#editor/schema/block";

type EditorTaskCheckboxProps = Checkbox.Root.Props;

/** The checkbox a task item renders. Receives Base UI Checkbox root props. */
type EditorTaskCheckbox = ComponentType<EditorTaskCheckboxProps>;

const UnstyledTaskCheckbox = (props: EditorTaskCheckboxProps) => (
  <Checkbox.Root {...props}>
    <Checkbox.Indicator />
  </Checkbox.Root>
);

const checkboxSlot = "task-item-checkbox";

interface TaskItemViewProps extends ReactNodeViewProps {
  checkbox: EditorTaskCheckbox;
  options: TaskItemOptions;
}

const TaskItemView = ({
  checkbox: TaskCheckbox,
  editor,
  getPos,
  node,
  options,
}: TaskItemViewProps) => {
  const editable = useEditorState({
    editor,
    selector: ({ editor: current }) => current.isEditable,
  });

  const checked = node.attrs.checked === true;

  return (
    <NodeViewWrapper data-slot="task-item">
      <span contentEditable={false} data-slot={checkboxSlot}>
        <TaskCheckbox
          aria-label={
            options.a11y?.checkboxLabel?.(node, checked) ??
            `Task item checkbox for ${node.textContent || "empty task item"}`
          }
          checked={checked}
          onCheckedChange={(next) => {
            if (!editor.isEditable) {
              options.onReadOnlyChecked?.(node, next);

              return;
            }

            editor
              .chain()
              .focus(undefined, { scrollIntoView: false })
              .command(({ tr }) => {
                const position = getPos();

                const current =
                  position === undefined ? null : tr.doc.nodeAt(position);

                if (position === undefined || !current) {
                  return false;
                }

                tr.setNodeMarkup(position, undefined, {
                  ...current.attrs,
                  checked: next,
                });

                return true;
              })
              .run();
          }}
          // Keep the caret where it is when the pointer toggles a task.
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          readOnly={!editable && options.onReadOnlyChecked === undefined}
        />
      </span>
      <NodeViewContent data-slot="task-item-content" />
    </NodeViewWrapper>
  );
};

/**
 * The block schema's task item, drawn with a Base UI checkbox beside its content. The document
 * JSON and HTML stay the same as Tiptap's TaskItem.
 */
const createTaskItem = (checkbox: EditorTaskCheckbox = UnstyledTaskCheckbox) =>
  blockTaskItem.extend({
    addNodeView() {
      const { options } = this;

      const View = (props: ReactNodeViewProps) => (
        <TaskItemView {...props} checkbox={checkbox} options={options} />
      );

      return ReactNodeViewRenderer(View, {
        as: "li",
        attrs: ({ node }) => ({
          "data-type": "taskItem",
          "data-checked": String(node.attrs.checked === true),
        }),
        // The checkbox handles its own events; ProseMirror handles the content.
        stopEvent: ({ event }) =>
          event.target instanceof Element &&
          event.target.closest(`[data-slot="${checkboxSlot}"]`) !== null &&
          !event.type.startsWith("drag") &&
          event.type !== "drop",
      });
    },
  });

export { createTaskItem };

export type { EditorTaskCheckbox, EditorTaskCheckboxProps };
