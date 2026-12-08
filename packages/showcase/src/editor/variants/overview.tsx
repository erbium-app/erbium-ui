import { Icon } from "@erbium/ui/components/icon";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbar,
  EditorToolbarCommand,
  EditorToolbarGroup,
  EditorToolbarSeparator,
} from "@erbium/ui/editor/editor";

const extensions = createEditorExtensions();

export default function EditorExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<p>Plan the launch.</p><ul data-type='taskList'><li data-type='taskItem' data-checked='false'><p>Draft the announcement.</p></li></ul>"
      extensions={extensions}
      label="Notes"
    >
      <EditorToolbar
        aria-label="Text formatting"
        className="border-b border-border p-1"
      >
        <EditorToolbarGroup aria-label="Text style">
          <EditorToolbarCommand action="toggleBold" aria-label="Bold">
            <Icon name="bold" />
          </EditorToolbarCommand>
          <EditorToolbarCommand action="toggleItalic" aria-label="Italic">
            <Icon name="italic" />
          </EditorToolbarCommand>
          <EditorToolbarCommand action="toggleUnderline" aria-label="Underline">
            <Icon name="underline" />
          </EditorToolbarCommand>
        </EditorToolbarGroup>
        <EditorToolbarSeparator />
        <EditorToolbarCommand action="toggleCode" aria-label="Inline code">
          <Icon name="code" />
        </EditorToolbarCommand>
      </EditorToolbar>
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
    </Editor>
  );
}
