import {
  createEditorExtensions,
  Editor,
  EditorContent,
} from "@erbium/ui/editor/editor";

const extensions = createEditorExtensions();

export default function RichTextEditorReadOnlyExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<h2>Release notes</h2><p>Read the <a href='https://erbium.dev'>changelog</a>.</p><ul data-type='taskList'><li data-type='taskItem' data-checked='true'><p>Publish the release.</p></li></ul>"
      extensions={extensions}
      label="Release notes"
      readOnly
    >
      <EditorContent className="[&_.tiptap]:p-3" />
    </Editor>
  );
}
