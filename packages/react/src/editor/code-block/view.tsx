import { CodeBlock } from "@tiptap/extension-code-block";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import type { ReactNodeViewProps } from "@tiptap/react";
import type { ComponentType, ReactNode } from "react";

import { useEditorReadOnly } from "#editor/context";

interface EditorCodeBlockProps {
  /** Render this editable pre/code pair exactly once. */
  children: ReactNode;
  language: string | null;
  readOnly: boolean;
  code: string;
  setLanguage: (language: string | null) => void;
}

const CodeBlockView = ({
  frame: Frame,
  editor,
  node,
  updateAttributes,
  getPos,
}: ReactNodeViewProps & { frame: ComponentType<EditorCodeBlockProps> }) => {
  const readOnly = useEditorReadOnly(editor);

  return (
    <NodeViewWrapper data-not-typeset="">
      <Frame
        language={String(node.attrs.language ?? "") || null}
        readOnly={readOnly}
        code={node.textContent}
        setLanguage={(language) => {
          const pos = getPos();

          if (
            editor.isEditable &&
            pos !== undefined &&
            editor.state.doc.nodeAt(pos) === node &&
            node.attrs.language !== language
          ) {
            updateAttributes({ language });
          }
        }}
      >
        <NodeViewContent<"pre"> as="pre" data-slot="editor-code-content" />
      </Frame>
    </NodeViewWrapper>
  );
};

const createCodeBlock = (frame: ComponentType<EditorCodeBlockProps>) =>
  CodeBlock.extend({
    addNodeView() {
      return ReactNodeViewRenderer(
        (props) => <CodeBlockView {...props} frame={frame} />,
        {
          contentDOMElementTag: "code",
          attrs: { "data-slot": "editor-code-block" },
        }
      );
    },
  });

export { createCodeBlock };

export type { EditorCodeBlockProps };
