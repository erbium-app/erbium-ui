import { editorCommands } from "@erbium-ui/react/editor";
import { MenuContent, MenuSeparator } from "@erbium/ui/components/menu";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
} from "@erbium/ui/editor/editor";
import {
  EditorBlockMenu,
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuTrigger,
} from "@erbium/ui/editor/editor-block-menu";

const extensions = createEditorExtensions();

export default function EditorBlockMenuExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<h3>Launch</h3><p>Write the announcement.</p><p>Schedule the release.</p>"
      extensions={extensions}
      label="Notes"
    >
      <EditorBlockMenuHandle>
        <EditorBlockMenu>
          <EditorBlockMenuTrigger aria-label="Block actions" />
          <MenuContent align="start" side="inline-start">
            <EditorBlockMenuItem command={editorCommands.duplicateBlock}>
              Duplicate
            </EditorBlockMenuItem>
            <EditorBlockMenuItem command={editorCommands.moveBlockUp}>
              Move up
            </EditorBlockMenuItem>
            <EditorBlockMenuItem command={editorCommands.moveBlockDown}>
              Move down
            </EditorBlockMenuItem>
            <MenuSeparator />
            <EditorBlockMenuItem command={editorCommands.deleteBlock}>
              Delete
            </EditorBlockMenuItem>
          </MenuContent>
        </EditorBlockMenu>
      </EditorBlockMenuHandle>
      <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:py-3 [&_.tiptap]:ps-12 [&_.tiptap]:pe-3" />
    </Editor>
  );
}
