import { useRender } from "@base-ui/react/use-render";
import type { Content, Editor, EditorEvents, Extensions } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { useEffect, useEffectEvent } from "react";
import type { ComponentProps, ReactElement } from "react";

import { resolveStateProp } from "#internal/resolve";
import type { StateProp } from "#internal/resolve";

import { EditorContext, useEditorInstance } from "./context";

/** The originating transaction and any follow-up transactions from plugins. */
type EditorDocumentChangeDetails = Pick<
  EditorEvents["update"],
  "transaction" | "appendedTransactions"
>;

interface EditorRootState extends Record<string, unknown> {
  /** Whether the document is read-only. */
  readOnly: boolean;
}

interface EditorRootSharedProps extends Omit<
  useRender.ComponentProps<"div", EditorRootState>,
  "className" | "defaultValue"
> {
  className?: StateProp<string | undefined, EditorRootState>;
  /** Receives an immutable snapshot. Call doc.toJSON() at the save boundary. */
  onDocumentChange?: (
    doc: Node,
    eventDetails: EditorDocumentChangeDetails
  ) => void;
}

interface ManagedEditorRootProps extends EditorRootSharedProps {
  editor?: never;
  /** The initial document. Use the editor instance to replace it after mounting. */
  defaultValue?: Content;
  extensions: Extensions;
  /** The editable element's accessible name. */
  label: string;
  readOnly?: boolean;
}

interface ExternalEditorRootProps extends EditorRootSharedProps {
  /** A consumer-owned instance. Its owner configures and destroys it. */
  editor: Editor | null;
  defaultValue?: never;
  extensions?: never;
  label?: never;
  readOnly?: never;
}

type EditorRootProps = ManagedEditorRootProps | ExternalEditorRootProps;

const EditorProvider = ({
  editor,
  readOnly: readOnlyProp,
  onDocumentChange,
  className,
  render,
  ...props
}: EditorRootSharedProps & {
  editor: Editor | null;
  readOnly?: boolean;
}): ReactElement => {
  const publish = useEffectEvent(
    ({
      editor: current,
      transaction,
      appendedTransactions,
    }: EditorEvents["update"]) => {
      // setEditable also emits an update, even though the document is unchanged.
      if (
        transaction.docChanged ||
        appendedTransactions.some((tr) => tr.docChanged)
      ) {
        onDocumentChange?.(current.state.doc, {
          transaction,
          appendedTransactions,
        });
      }
    }
  );

  useEffect(() => {
    editor?.on("update", publish);

    return () => {
      editor?.off("update", publish);
    };
  }, [editor]);

  // A managed root knows its mode; an external instance reports its own.
  const externalReadOnly = useEditorState({
    editor,
    selector: ({ editor: current }) => current?.isEditable === false,
  });

  const state: EditorRootState = {
    readOnly: readOnlyProp ?? externalReadOnly === true,
  };

  const element = useRender({
    render,
    state,
    defaultTagName: "div",
    props: { ...props, className: resolveStateProp(className, state) },
  });

  return <EditorContext value={editor}>{element}</EditorContext>;
};

const ManagedEditorRoot = ({
  defaultValue,
  extensions,
  label,
  readOnly = false,
  ...props
}: ManagedEditorRootProps) => {
  const editor = useEditor({
    content: defaultValue,
    editable: !readOnly,
    editorProps: {
      attributes: {
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    extensions,
  });

  useEffect(() => {
    if (editor && editor.isEditable === readOnly) {
      editor.setEditable(!readOnly, false);
    }
  }, [editor, readOnly]);

  return <EditorProvider {...props} editor={editor} readOnly={readOnly} />;
};

/**
 * Shares a Tiptap instance with the editor parts. With `extensions` and a `label` it creates
 * and destroys its own instance; with `editor` it renders a consumer-owned one.
 */
const EditorRoot = (props: EditorRootProps) =>
  props.editor === undefined ? (
    <ManagedEditorRoot {...props} />
  ) : (
    <EditorProvider {...props} />
  );

type EditorContentProps = Omit<ComponentProps<typeof EditorContent>, "editor">;

/** The editing surface. Render one per editor. */
const EditorRootContent = (props: EditorContentProps) => {
  const editor = useEditorInstance();

  return <EditorContent {...props} editor={editor} />;
};

export { EditorRoot, EditorRootContent };

export type {
  EditorContentProps,
  EditorRootProps,
  EditorRootState,
  EditorDocumentChangeDetails,
};
