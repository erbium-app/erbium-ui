import { createEditorReferenceView } from "@erbium-ui/react/editor";
import type { EditorReferenceViewProps } from "@erbium-ui/react/editor";
import {
  createEditorReferenceExtensions as createReferencePreset,
  editorReferenceText,
} from "@erbium-ui/react/editor/reference";

import { ReferenceMention } from "#blocks/reference-preview";

// In the editor the caret moves past a mention, and Backspace removes it as its button does;
// read-only, Tab reaches it.
const EditorReferenceMention = ({
  reference,
  editable,
  selected,
  remove,
}: EditorReferenceViewProps) =>
  reference ? (
    <ReferenceMention
      reference={reference}
      tabIndex={editable ? -1 : undefined}
      selected={selected}
      onRemove={editable ? remove : undefined}
    />
  ) : (
    editorReferenceText(undefined)
  );

const view = createEditorReferenceView(EditorReferenceMention);

/**
 * Inline references drawn as mentions with Erbium's preview. Pass them to the composer preset's
 * `extensions`, and wrap the editor in a `ReferencePreview` that resolves them. Enter on a
 * selected mention opens it in the lightbox.
 */
const createEditorReferenceExtensions = () => createReferencePreset(view);

export { createEditorReferenceExtensions, view as editorReferenceView };
