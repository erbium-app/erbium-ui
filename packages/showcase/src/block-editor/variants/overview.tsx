import { BlockEditor } from "@erbium/ui/blocks/block-editor";

export default function BlockEditorExample() {
  return (
    <div
      className="relative h-dvh w-full min-w-0 overflow-auto overscroll-contain in-data-[slot=component-preview]:h-full"
      data-preview-fill=""
    >
      <BlockEditor
        className="flex min-h-full flex-col rounded-none border-0 [&_.tiptap]:w-full [&_.tiptap:focus-visible]:ring-inset [&>[data-slot=editor-content]]:flex [&>[data-slot=editor-content]]:flex-1"
        label="Project notes"
        defaultContent="<h1>Project notes</h1><p>Select text to format it, or type / to choose a block.</p>"
      />
    </div>
  );
}
