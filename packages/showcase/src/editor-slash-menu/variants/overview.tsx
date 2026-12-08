import { editorCommands } from "@erbium-ui/react/editor";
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
  { command: editorCommands.paragraph, label: "Text", keywords: ["paragraph"] },
  {
    command: editorCommands.heading1,
    label: "Heading 1",
    keywords: ["h1", "title"],
  },
  { command: editorCommands.heading2, label: "Heading 2", keywords: ["h2"] },
  {
    command: editorCommands.bulletList,
    label: "Bulleted list",
    keywords: ["ul"],
  },
  {
    command: editorCommands.taskList,
    label: "To-do list",
    keywords: ["todo", "task"],
  },
  {
    command: editorCommands.blockquote,
    label: "Quote",
    keywords: ["blockquote"],
  },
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
            {(item) => <EditorSlashMenuItem key={item.label} value={item} />}
          </EditorSlashMenuList>
        </EditorSlashMenuPopup>
      </EditorSlashMenu>
    </Editor>
  );
}
