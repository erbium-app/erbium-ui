import { Toolbar } from "@base-ui/react/toolbar";
import type { Content, Editor, Extensions, JSONContent } from "@tiptap/core";
import { getMarkRange, isTextSelection } from "@tiptap/core";
import type { BubbleMenuPluginProps } from "@tiptap/extension-bubble-menu";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { ComponentProps } from "react";

import {
  EditorContext,
  EditorSelectionToolbarContext,
  useEditorInstance,
} from "./context";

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
  const publishDocument = useEffectEvent(
    ({ editor: current }: { editor: Editor }) => {
      onDocumentChange?.(current.getJSON());
    }
  );

  useEffect(() => {
    editor?.on("update", publishDocument);

    return () => {
      editor?.off("update", publishDocument);
    };
  }, [editor]);

  return (
    <EditorContext value={editor}>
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

// Show for selected text, a selected node, or a caret inside a link.
const showSelectionToolbar: NonNullable<
  BubbleMenuPluginProps["shouldShow"]
> = ({ editor, element, view, state, from, to }) => {
  const focused =
    view.hasFocus() || element.contains(element.ownerDocument.activeElement);

  if (!focused || !editor.isEditable) {
    return false;
  }

  const { selection, doc, schema } = state;

  if (selection.empty) {
    return (
      schema.marks.link !== undefined &&
      isTextSelection(selection) &&
      getMarkRange(selection.$from, schema.marks.link) !== undefined
    );
  }

  return !isTextSelection(selection) || doc.textBetween(from, to).length > 0;
};

const EditorSelectionToolbar = (props: EditorSelectionToolbarProps) => {
  const editor = useEditorInstance();
  const menu = useRef<HTMLDivElement>(null);
  // The menu element while it is shown.
  const [shown, setShown] = useState<HTMLElement | null>(null);

  const options = useMemo(
    () => ({
      placement: "top" as const,
      offset: 8,
      onShow: () => {
        if (menu.current) {
          menu.current.tabIndex = -1;
        }

        setShown(menu.current);
      },
      onHide: () => {
        setShown(null);
      },
    }),
    []
  );

  return editor && !editor.isDestroyed ? (
    <BubbleMenu
      editor={editor}
      options={options}
      ref={menu}
      shouldShow={showSelectionToolbar}
      updateDelay={0}
    >
      {/* Base UI registers toolbar items only once their DOM is connected. */}
      {shown && (
        <EditorSelectionToolbarContext value={shown}>
          <Toolbar.Root {...props} />
        </EditorSelectionToolbarContext>
      )}
    </BubbleMenu>
  ) : null;
};

const commandMarks = {
  toggleBold: "bold",
  toggleItalic: "italic",
  toggleUnderline: "underline",
  toggleStrike: "strike",
  toggleCode: "code",
  toggleHighlight: "highlight",
} as const;

interface EditorCommandProps extends Toolbar.Button.Props {
  action: keyof typeof commandMarks;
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
        active: current?.isActive(commandMarks[action]) ?? false,
        enabled: editable && (current.can()[action]?.() ?? false),
      };
    },
  });

  const blocked = disabled === true || state?.enabled !== true;

  return (
    <Toolbar.Button
      {...props}
      aria-pressed={state?.active === true}
      data-pressed={state?.active === true ? "" : undefined}
      disabled={blocked}
      onClick={(event) => {
        onClick?.(event);

        if (
          !event.defaultPrevented &&
          !blocked &&
          editor?.isEditable === true &&
          !editor.isDestroyed
        ) {
          const button = event.currentTarget;

          if (button.ownerDocument.activeElement === button) {
            editor.commands[action]?.();
          } else {
            editor.chain().focus()[action]?.().run();
          }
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
