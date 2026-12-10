import { ScrollArea } from "@erbium/ui/components/scroll-area";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsPreview,
  TableOfContentsRail,
  TableOfContentsTick,
  TableOfContentsTrigger,
} from "@erbium/ui/components/table-of-contents";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
} from "@erbium/ui/editor/editor";
import { EditorTableOfContents } from "@erbium/ui/editor/editor-table-of-contents";

const extensions = createEditorExtensions();

const document = `
  <h1>Project notes</h1>
  <p>Edit a heading, or add one with # and a space. The rail follows.</p>
  <h2>Design</h2>
  <p>Review the first draft with the team and collect feedback.</p>
  <h3>Typography</h3>
  <p>Check the headings at every width.</p>
  <h3>Motion</h3>
  <p>Keep it short, and respect reduced motion.</p>
  <h2>Development</h2>
  <p>Build and test the editor interactions.</p>
  <h3>Keyboard</h3>
  <p>Reach every control without a pointer.</p>
  <h2>Release</h2>
  <p>Write the release notes and share the preview.</p>
`;

export default function EditorTableOfContentsExample() {
  return (
    <Editor
      className="relative w-full max-w-xl rounded-lg border border-border"
      defaultValue={document}
      extensions={extensions}
      label="Project notes"
    >
      <ScrollArea className="h-96">
        <EditorContent className="[&_.tiptap]:py-4 [&_.tiptap]:ps-20 [&_.tiptap]:pe-6" />
      </ScrollArea>
      <EditorTableOfContents>
        <TableOfContents
          aria-label="Headings"
          className="absolute inset-y-0 inset-s-3 flex items-center"
        >
          <TableOfContentsRail>
            {(entry) => (
              <TableOfContentsItem key={entry.id} entry={entry}>
                <TableOfContentsTrigger>
                  <TableOfContentsTick />
                </TableOfContentsTrigger>
              </TableOfContentsItem>
            )}
          </TableOfContentsRail>
          <TableOfContentsPreview />
        </TableOfContents>
      </EditorTableOfContents>
    </Editor>
  );
}
