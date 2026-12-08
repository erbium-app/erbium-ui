import { editorCommands } from "@erbium-ui/react/editor";
import { Icon } from "@erbium/ui/components/icon";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbar,
  EditorToolbarButton,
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
          <EditorToolbarButton command={editorCommands.bold} aria-label="Bold">
            <Icon name="bold" />
          </EditorToolbarButton>
          <EditorToolbarButton
            command={editorCommands.italic}
            aria-label="Italic"
          >
            <Icon name="italic" />
          </EditorToolbarButton>
          <EditorToolbarButton
            command={editorCommands.underline}
            aria-label="Underline"
          >
            <Icon name="underline" />
          </EditorToolbarButton>
        </EditorToolbarGroup>
        <EditorToolbarSeparator />
        <EditorToolbarButton
          command={editorCommands.code}
          aria-label="Inline code"
        >
          <Icon name="code" />
        </EditorToolbarButton>
      </EditorToolbar>
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
    </Editor>
  );
}
