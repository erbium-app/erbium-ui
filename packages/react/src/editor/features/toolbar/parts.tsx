import { Toolbar } from "@base-ui/react/toolbar";
import { getMarkRange, isTextSelection } from "@tiptap/core";
import type { BubbleMenuPluginProps } from "@tiptap/extension-bubble-menu";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useMemo, useRef, useState } from "react";

import { EditorBubbleMenuContext, useEditorInstance } from "../../context";

type EditorBubbleMenuRootProps = Toolbar.Root.Props;

// Show for selected text, a selected node, or a caret inside a link.
const showBubbleMenu: NonNullable<BubbleMenuPluginProps["shouldShow"]> = ({
  editor,
  element,
  view,
  state,
  from,
  to,
}) => {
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

/**
 * A floating Base UI toolbar at the text selection, or at a caret inside a link, positioned by
 * Tiptap's BubbleMenu.
 */
const EditorBubbleMenuRoot = (props: EditorBubbleMenuRootProps) => {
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
      shouldShow={showBubbleMenu}
      updateDelay={0}
    >
      {/* Base UI registers toolbar items only once their DOM is connected. */}
      {shown && (
        <EditorBubbleMenuContext value={shown}>
          <Toolbar.Root {...props} />
        </EditorBubbleMenuContext>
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

type EditorToolbarCommandAction = keyof typeof commandMarks;

interface EditorToolbarCommandProps extends Toolbar.Button.Props {
  action: EditorToolbarCommandAction;
}

/** A toolbar button that toggles a mark. Pressed while the mark is active. */
const EditorToolbarCommand = ({
  action,
  disabled,
  onClick,
  onMouseDown,
  ...props
}: EditorToolbarCommandProps) => {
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

export { EditorBubbleMenuRoot, EditorToolbarCommand };

export type {
  EditorBubbleMenuRootProps,
  EditorToolbarCommandAction,
  EditorToolbarCommandProps,
};
