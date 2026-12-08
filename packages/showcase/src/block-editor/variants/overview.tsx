import { BlockEditor } from "@erbium/ui/blocks/block-editor";

const document = `
  <h1>Project notes</h1>
  <p>Hover a block, then click its handle for actions or drag it to reorder the page.</p>
  <h2>Design</h2>
  <ul><li><p>Review the first draft with the team.</p></li><li><p>Collect feedback.</p></li></ul>
  <h2>Development</h2>
  <p>Build and test the editor interactions.</p>
  <pre><code>vp run react:test</code></pre>
  <hr>
  <h2>Release</h2>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="true"><p>Write the release notes.</p></li>
    <li data-type="taskItem" data-checked="false"><p>Share the preview.</p></li>
  </ul>
`;

export default function BlockEditorExample() {
  return (
    <div
      className="relative h-dvh w-full min-w-0 overflow-auto overscroll-contain in-data-[slot=component-preview]:h-full"
      data-preview-fill=""
    >
      <BlockEditor
        className="flex min-h-full flex-col rounded-none border-0 [&_.tiptap]:w-full [&_.tiptap:focus-visible]:ring-inset [&>[data-slot=editor-content]]:flex [&>[data-slot=editor-content]]:flex-1"
        label="Project notes"
        defaultContent={document}
      />
    </div>
  );
}
