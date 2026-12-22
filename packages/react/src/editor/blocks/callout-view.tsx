import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import type { ReactNodeViewProps } from "@tiptap/react";
import type { ComponentType, ReactNode } from "react";

import { useEditorReadOnly } from "#editor/context";

import { Callout, readCalloutTone } from "./callout";
import type { CalloutTone } from "./callout";

interface EditorCalloutProps {
  /** The editable blocks. Render them exactly once. */
  children: ReactNode;
  tone: CalloutTone;
  readOnly: boolean;
  setTone: (tone: CalloutTone) => void;
}

const CalloutView = ({
  frame: Frame,
  editor,
  node,
  updateAttributes,
}: ReactNodeViewProps & { frame: ComponentType<EditorCalloutProps> }) => (
  <NodeViewWrapper role="note">
    <Frame
      tone={readCalloutTone(String(node.attrs.tone))}
      readOnly={useEditorReadOnly(editor)}
      setTone={(tone) => {
        if (editor.isEditable) {
          updateAttributes({ tone });
        }
      }}
    >
      <NodeViewContent data-slot="editor-callout-content" />
    </Frame>
  </NodeViewWrapper>
);

const createCallout = (frame: ComponentType<EditorCalloutProps>) =>
  Callout.extend({
    addNodeView: () =>
      ReactNodeViewRenderer(
        (props) => <CalloutView {...props} frame={frame} />,
        { attrs: { "data-slot": "editor-callout" } }
      ),
  });

export { createCallout };

export type { EditorCalloutProps };
