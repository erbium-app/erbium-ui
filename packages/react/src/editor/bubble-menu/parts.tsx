import { Toolbar } from "@base-ui/react/toolbar";
import { getMarkRange, isTextSelection } from "@tiptap/core";
import type { BubbleMenuPluginProps } from "@tiptap/extension-bubble-menu";
import { BubbleMenu } from "@tiptap/react/menus";
import { useMemo, useRef, useState } from "react";

import { EditorPortalContainerContext, useEditorInstance } from "../context";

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
        <EditorPortalContainerContext value={shown}>
          <Toolbar.Root {...props} />
        </EditorPortalContainerContext>
      )}
    </BubbleMenu>
  ) : null;
};

export { EditorBubbleMenuRoot };

export type { EditorBubbleMenuRootProps };
