import { Toolbar } from "@base-ui/react/toolbar";
import type { Content, Editor, Extensions, JSONContent } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useEffect, useEffectEvent } from "react";
import type { ComponentProps } from "react";

import { EditorContext, useEditorInstance } from "./context";

interface EditorRootSharedProps extends ComponentProps<"div"> {
  onDocumentChange?: (document: JSONContent) => void;
}

interface ManagedEditorRootProps extends EditorRootSharedProps {
  editor?: never;
  /** Initial document. Use the editor instance to replace it after mounting. */
  defaultContent?: Content;
  extensions: Extensions;
  label: string;
  readOnly?: boolean;
}

interface ExternalEditorRootProps extends EditorRootSharedProps {
  editor: Editor | null;
  defaultContent?: never;
  extensions?: never;
  label?: never;
  readOnly?: never;
}

type EditorRootProps = ManagedEditorRootProps | ExternalEditorRootProps;

const EditorProvider = ({
  editor,
  onDocumentChange,
  ...props
}: EditorRootSharedProps & { editor: Editor | null }) => {
  const publishDocument = useEffectEvent((current: Editor) => {
    onDocumentChange?.(current.getJSON());
  });

  useEffect(() => {
    const onUpdate = () => {
      if (editor) {
        publishDocument(editor);
      }
    };

    editor?.on("update", onUpdate);

    return () => {
      editor?.off("update", onUpdate);
    };
  }, [editor]);

  return (
    <EditorContext value={{ editor }}>
      <div {...props} />
    </EditorContext>
  );
};

const ManagedEditorRoot = ({
  defaultContent,
  extensions,
  label,
  readOnly = false,
  ...props
}: ManagedEditorRootProps) => {
  const editor = useEditor({
    content: defaultContent,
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

  return <EditorProvider {...props} editor={editor} />;
};

const EditorRoot = (props: EditorRootProps) =>
  props.editor === undefined ? (
    <ManagedEditorRoot {...props} />
  ) : (
    <EditorProvider {...props} />
  );

type EditorContentProps = Omit<ComponentProps<typeof EditorContent>, "editor">;

const EditorSurface = (props: EditorContentProps) => {
  const editor = useEditorInstance();

  return <EditorContent {...props} editor={editor} />;
};

type EditorSelectionToolbarProps = Toolbar.Root.Props;

const selectionToolbarOptions = { placement: "top", offset: 8 } as const;

const EditorSelectionToolbar = (props: EditorSelectionToolbarProps) => {
  const editor = useEditorInstance();

  return editor && !editor.isDestroyed ? (
    <BubbleMenu
      editor={editor}
      options={selectionToolbarOptions}
      updateDelay={0}
    >
      <Toolbar.Root {...props} />
    </BubbleMenu>
  ) : null;
};

interface EditorCommandProps extends Toolbar.Button.Props {
  action: "toggleBold";
}

const EditorCommand = ({
  action,
  disabled,
  onClick,
  onMouseDown,
  ...props
}: EditorCommandProps) => {
  const editor = useEditorInstance();

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const editable =
        current !== null && current.isEditable && !current.isDestroyed;

      return {
        active: current?.isActive("bold") ?? false,
        enabled: editable && (current.can()[action]?.() ?? false),
      };
    },
  });

  const blocked = disabled === true || state?.enabled !== true;

  return (
    <Toolbar.Button
      {...props}
      aria-pressed={state?.active === true}
      data-active={state?.active === true ? "" : undefined}
      disabled={blocked}
      onClick={(event) => {
        onClick?.(event);

        if (
          !event.defaultPrevented &&
          !blocked &&
          editor?.isEditable === true &&
          !editor.isDestroyed
        ) {
          editor.chain().focus()[action]().run();
        }
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);

        if (event.button === 0 && !blocked) {
          event.preventDefault();
        }
      }}
      type="button"
    />
  );
};

export { EditorCommand, EditorRoot, EditorSelectionToolbar, EditorSurface };

export type {
  EditorCommandProps,
  EditorContentProps,
  EditorRootProps,
  EditorSelectionToolbarProps,
};
