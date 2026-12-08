import { BlockEditor } from "@erbium/ui/blocks/block-editor";

export default function BlockEditorExample() {
  return (
    <BlockEditor
      label="Project notes"
      defaultContent="<h1>Project notes</h1><p>Select text to format it, or type / to choose a block.</p>"
    />
  );
}
