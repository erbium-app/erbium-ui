export {
  editorReferenceKey,
  editorReferenceText,
  readEditorAttachments,
  readEditorReference,
  readEditorReferences,
  restoreEditorReferences,
} from "./core";

export type { EditorReference } from "./core";

export {
  attachEditorReference,
  attachEditorReferences,
  detachEditorReference,
  editorReferenceItem,
  insertEditorReference,
  moveEditorAttachment,
} from "./commands";

export { createEditorReferenceExtensions } from "./node";

export type {
  EditorReferenceActivateDetails,
  EditorReferenceOptions,
} from "./node";

export { projectEditorReferences } from "./projection";

export type {
  EditorReferenceManifestEntry,
  EditorReferencePart,
  EditorReferenceProjection,
} from "./projection";
