import { Icon } from "@erbium/ui/components/icon";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarCommand,
} from "@erbium/ui/editor/editor";
import { EditorBubbleMenu } from "@erbium/ui/editor/editor-bubble-menu";

const extensions = createEditorExtensions();

export default function EditorBubbleMenuExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<p>Select any of these words to format them.</p>"
      extensions={extensions}
      label="Notes"
    >
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
      <EditorBubbleMenu aria-label="Text formatting">
        <EditorToolbarCommand action="toggleBold" aria-label="Bold">
          <Icon name="bold" />
        </EditorToolbarCommand>
        <EditorToolbarCommand action="toggleItalic" aria-label="Italic">
          <Icon name="italic" />
        </EditorToolbarCommand>
        <EditorToolbarCommand action="toggleUnderline" aria-label="Underline">
          <Icon name="underline" />
        </EditorToolbarCommand>
        <EditorToolbarCommand action="toggleCode" aria-label="Inline code">
          <Icon name="code" />
        </EditorToolbarCommand>
      </EditorBubbleMenu>
    </Editor>
  );
}
