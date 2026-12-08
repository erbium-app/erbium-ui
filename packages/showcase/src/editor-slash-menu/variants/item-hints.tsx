import type { EditorSlashItem } from "@erbium-ui/react/editor";
import { Kbd } from "@erbium/ui/components/kbd";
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
  { action: "heading1", label: "Heading 1", keywords: ["h1"], hint: "#" },
  { action: "heading2", label: "Heading 2", keywords: ["h2"], hint: "##" },
  { action: "bulletList", label: "Bulleted list", keywords: ["ul"], hint: "-" },
  {
    action: "orderedList",
    label: "Numbered list",
    keywords: ["ol"],
    hint: "1.",
  },
  { action: "blockquote", label: "Quote", keywords: ["blockquote"], hint: ">" },
  { action: "codeBlock", label: "Code block", keywords: ["code"], hint: "```" },
] satisfies (EditorSlashItem & { hint: string })[];

export default function EditorSlashMenuItemHintsExample() {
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
            {(item) => (
              <EditorSlashMenuItem key={item.action} value={item}>
                {item.label}
                <Kbd className="ms-auto">
                  {items.find(({ action }) => action === item.action)?.hint}
                </Kbd>
              </EditorSlashMenuItem>
            )}
          </EditorSlashMenuList>
        </EditorSlashMenuPopup>
      </EditorSlashMenu>
    </Editor>
  );
}
