import { editorCommands } from "@erbium-ui/react/editor";
import { Icon } from "@erbium/ui/components/icon";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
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
        <EditorToolbarButton
          command={editorCommands.code}
          aria-label="Inline code"
        >
          <Icon name="code" />
        </EditorToolbarButton>
      </EditorBubbleMenu>
    </Editor>
  );
}
