import { Icon } from "@erbium/ui/components/icon";
import {
  createEditorExtensions,
  Editor,
  EditorCommand,
  EditorContent,
  EditorToolbar,
} from "@erbium/ui/editor/editor";

const extensions = createEditorExtensions();

export default function EditorExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultContent="<p>Plan the launch.</p><ul data-type='taskList'><li data-type='taskItem' data-checked='false'><p>Draft the announcement.</p></li></ul>"
      extensions={extensions}
      label="Notes"
    >
      <EditorToolbar
        aria-label="Text formatting"
        className="border-b border-border p-1"
      >
        <EditorCommand action="toggleBold" aria-label="Bold">
          <Icon name="bold" />
        </EditorCommand>
        <EditorCommand action="toggleItalic" aria-label="Italic">
          <Icon name="italic" />
        </EditorCommand>
        <EditorCommand action="toggleUnderline" aria-label="Underline">
          <Icon name="underline" />
        </EditorCommand>
      </EditorToolbar>
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
    </Editor>
  );
}
