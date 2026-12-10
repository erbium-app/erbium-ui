import { TableOfContentsRoot } from "../../table-of-contents/parts";
import type { TableOfContentsRootProps } from "../../table-of-contents/parts";
import { useEditorInstance } from "../context";
import { useEditorHeadingsSource } from "./source";

type EditorTableOfContentsRootProps = Omit<TableOfContentsRootProps, "source">;

/**
 * A table of contents of the editor's headings. Compose its views with the `TableOfContents`
 * parts, using `Trigger` because these headings have no URL.
 */
const EditorTableOfContentsRoot = (props: EditorTableOfContentsRootProps) => {
  const source = useEditorHeadingsSource(useEditorInstance());

  return <TableOfContentsRoot {...props} source={source} />;
};

export { EditorTableOfContentsRoot };

export type { EditorTableOfContentsRootProps };
