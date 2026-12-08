import { Button } from "@erbium/ui/components/button";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbar,
} from "@erbium/ui/editor/editor";
import {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "@erbium/ui/editor/editor-link";

const extensions = createEditorExtensions();

export default function EditorLinkStaticToolbarExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<p>Select a word, then add a link.</p>"
      extensions={extensions}
      label="Notes"
    >
      <EditorToolbar
        aria-label="Text formatting"
        className="border-b border-border p-1"
      >
        <EditorLink>
          <EditorLinkTrigger aria-label="Link" />
          <EditorLinkPopup>
            <EditorLinkForm>
              <EditorLinkInput
                aria-label="Link URL"
                placeholder="Paste or type a link"
              />
              <Button size="sm" type="submit">
                Apply
              </Button>
              <EditorLinkRemove aria-label="Remove link" />
            </EditorLinkForm>
          </EditorLinkPopup>
        </EditorLink>
      </EditorToolbar>
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
    </Editor>
  );
}
