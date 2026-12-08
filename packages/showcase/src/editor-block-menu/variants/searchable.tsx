import { editorCommands } from "@erbium-ui/react/editor";
import {
  MenuContent,
  MenuEmpty,
  MenuList,
  MenuSearch,
} from "@erbium/ui/components/menu";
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

export default function EditorBlockMenuSearchableExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<h3>Launch</h3><p>Write the announcement.</p><p>Schedule the release.</p>"
      extensions={extensions}
      label="Notes"
    >
      <EditorBlockMenuHandle>
        <EditorBlockMenu searchable>
          <EditorBlockMenuTrigger aria-label="Block actions" />
          <MenuContent align="start" side="inline-start" className="w-56">
            <MenuSearch aria-label="Search block actions" />
            <MenuEmpty />
            <MenuList>
              <EditorBlockMenuItem command={editorCommands.duplicateBlock}>
                Duplicate
              </EditorBlockMenuItem>
              <EditorBlockMenuItem command={editorCommands.moveBlockUp}>
                Move up
              </EditorBlockMenuItem>
              <EditorBlockMenuItem command={editorCommands.moveBlockDown}>
                Move down
              </EditorBlockMenuItem>
              <EditorBlockMenuItem command={editorCommands.deleteBlock}>
                Delete
              </EditorBlockMenuItem>
            </MenuList>
          </MenuContent>
        </EditorBlockMenu>
      </EditorBlockMenuHandle>
      <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:py-3 [&_.tiptap]:ps-12 [&_.tiptap]:pe-3" />
    </Editor>
  );
}
