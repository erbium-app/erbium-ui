import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import type { ReactNodeViewProps } from "@tiptap/react";
import type { ComponentType, MouseEvent } from "react";

import { useEditorReadOnly } from "#editor/context";

import { readEditorReference } from "./core";
import type { EditorReference } from "./core";
import type { EditorReferenceOptions } from "./node";

interface EditorReferenceViewProps {
  /** The stored reference, or `null` when its attributes are invalid. */
  reference: EditorReference | null;
  /** Whether the editor accepts changes. Editable mentions stay out of the Tab order. */
  editable: boolean;
  /** Whether the reference is the selected node. */
  selected: boolean;
}

/** Draws an inline reference. Render a `button` to make it activatable. */
type EditorReferenceView = ComponentType<EditorReferenceViewProps>;

const controlSelector = "button, [role='button']";

const isControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest(controlSelector) !== null;

// Pressing a control keeps focus and the selection in the text, so whatever it opens can return
// focus to the same place.
const keepEditorFocus = (event: MouseEvent) => {
  if (event.button === 0 && isControl(event.target)) {
    event.preventDefault();
  }
};

const ReferenceNodeView = ({
  editor,
  node,
  selected,
  mention: Mention,
}: ReactNodeViewProps & { mention: EditorReferenceView }) => {
  const editable = !useEditorReadOnly(editor);

  return (
    <NodeViewWrapper
      as="span"
      data-slot="editor-reference"
      onMouseDown={editable ? keepEditorFocus : undefined}
    >
      <Mention
        reference={readEditorReference(node.attrs)}
        editable={editable}
        selected={selected}
      />
    </NodeViewWrapper>
  );
};

/**
 * Options for `createEditorReferenceExtensions` that draw each reference with `view`. Enter on a
 * selected reference activates the first button the view renders.
 */
const createEditorReferenceView = (
  view: EditorReferenceView
): Required<EditorReferenceOptions> => ({
  nodeView: ReactNodeViewRenderer(
    (props: ReactNodeViewProps) => (
      <ReferenceNodeView {...props} mention={view} />
    ),
    {
      as: "span",
      // Controls in the view handle their own pointer and key events.
      stopEvent: ({ event }) => isControl(event.target),
    }
  ),
  onActivate: ({ element }) => {
    const control = element?.querySelector<HTMLElement>(controlSelector);

    control?.click();

    return control !== null && control !== undefined;
  },
});

export { createEditorReferenceView };

export type { EditorReferenceView, EditorReferenceViewProps };
