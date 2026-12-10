import { EditorTableOfContents as EditorTableOfContentsPrimitive } from "@erbium-ui/react/editor";
import type { EditorTableOfContentsRootProps } from "@erbium-ui/react/editor";

/**
 * Lists the editor's headings. Place it inside `Editor` and fill it with the `TableOfContents`
 * parts, using `TableOfContentsTrigger` because these headings have no URL.
 */
const EditorTableOfContents = (props: EditorTableOfContentsRootProps) => (
  <EditorTableOfContentsPrimitive.Root {...props} />
);

export { EditorTableOfContents };
