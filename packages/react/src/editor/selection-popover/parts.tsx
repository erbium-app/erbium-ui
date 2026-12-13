import { useEditorState } from "@tiptap/react";
import { createContext, use } from "react";

import { useEditorInstance } from "#editor/context";
import { missingContext } from "#internal/dom";
import {
  SelectionPopoverContainerContext,
  SelectionPopoverRoot,
} from "#selection-popover/parts";
import type { SelectionPopoverRootProps } from "#selection-popover/parts";

import { useEditorSelectionSource } from "./source";
import type { EditorSelectionTarget } from "./target";

const TargetContext = createContext<EditorSelectionTarget | null | undefined>(
  undefined
);

/** The range a panel opened on, even if the live editor selection moves. */
const useEditorSelectionTarget = () => {
  const target = use(TargetContext);

  return target === undefined
    ? missingContext(
        "useEditorSelectionTarget",
        "<EditorSelectionPopover.Root>"
      )
    : target;
};

// Tiptap's EditorContent owns the editor's parent and moves all of its children when it mounts and
// unmounts, which would carry an open view away from React. Views render beside EditorContent.
const besideEditorContent = (content: Element) =>
  content.parentElement?.parentElement ?? null;

type EditorSelectionPopoverRootProps = Omit<
  SelectionPopoverRootProps,
  "source"
>;

/**
 * A selection popover that follows the editor's selection. Compose its views with the
 * `SelectionPopover` parts.
 */
const EditorSelectionPopoverRoot = (props: EditorSelectionPopoverRootProps) => {
  const editor = useEditorInstance();
  const source = useEditorSelectionSource(editor);

  const target = useEditorState({
    editor,
    selector: source.getTarget,
    equalityFn: Object.is,
  });

  return (
    <SelectionPopoverContainerContext value={besideEditorContent}>
      <TargetContext value={target}>
        <SelectionPopoverRoot {...props} source={source} />
      </TargetContext>
    </SelectionPopoverContainerContext>
  );
};

export { EditorSelectionPopoverRoot, useEditorSelectionTarget };

export type { EditorSelectionPopoverRootProps };
