import { editorCommands } from "@erbium-ui/react/editor";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
} from "@erbium/ui/editor/editor";
import { EditorBubbleMenu } from "@erbium/ui/editor/editor-bubble-menu";
import {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "@erbium/ui/editor/editor-link";

const extensions = createEditorExtensions();

export default function EditorLinkExample() {
  return (
    <Editor
      className="w-full max-w-md rounded-lg border border-border"
      defaultValue="<p>Read the <a href='https://erbium.dev'>docs</a> before you start.</p>"
      extensions={extensions}
      label="Notes"
    >
      <EditorContent className="[&_.tiptap]:min-h-24 [&_.tiptap]:p-3" />
      <EditorBubbleMenu aria-label="Text formatting">
        <EditorToolbarButton command={editorCommands.bold} aria-label="Bold">
          <Icon name="bold" />
        </EditorToolbarButton>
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
      </EditorBubbleMenu>
    </Editor>
  );
}
