import { Button } from "@erbium/ui/components/button";
import { Toolbar } from "@erbium/ui/components/toolbar";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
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
      <Toolbar aria-label="Text formatting" className="m-1">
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
      </Toolbar>
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
    </Editor>
  );
}
