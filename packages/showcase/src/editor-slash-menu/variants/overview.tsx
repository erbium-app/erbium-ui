import type { EditorSlashItem } from "@erbium-ui/react/editor";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
} from "@erbium/ui/editor/editor";
import {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
} from "@erbium/ui/editor/editor-slash-menu";

const extensions = createEditorExtensions();

const items = [
  { action: "paragraph", label: "Text", keywords: ["paragraph"] },
  { action: "heading1", label: "Heading 1", keywords: ["h1", "title"] },
  { action: "heading2", label: "Heading 2", keywords: ["h2"] },
  { action: "bulletList", label: "Bulleted list", keywords: ["ul"] },
  { action: "taskList", label: "To-do list", keywords: ["todo", "task"] },
  { action: "blockquote", label: "Quote", keywords: ["blockquote"] },
] satisfies EditorSlashItem[];

export default function EditorSlashMenuExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<p>Type a slash on the next line.</p><p></p>"
      extensions={extensions}
      label="Notes"
    >
      <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:p-3" />
      <EditorSlashMenu items={items}>
        <EditorSlashMenuPopup>
          <EditorSlashMenuList aria-label="Insert block">
            {(item) => <EditorSlashMenuItem key={item.action} value={item} />}
          </EditorSlashMenuList>
        </EditorSlashMenuPopup>
      </EditorSlashMenu>
    </Editor>
  );
}
