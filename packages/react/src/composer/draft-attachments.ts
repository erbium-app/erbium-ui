import { useEditorState } from "@tiptap/react";

import { useOptionalDropzone } from "#dropzone/parts";
import { useEditorInstance, useEditorReadOnly } from "#editor/context";
import { runEditorCommand } from "#editor/core";
import {
  attachEditorReference,
  detachEditorReference,
} from "#editor/reference/commands";
import { readEditorAttachments } from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";

import { useFiles } from "./attachments";
import { useControls } from "./controls";
import { sendOrder } from "./core";

const none: readonly EditorReference[] = [];

// Without `attachments` on the root there is no dropzone to take files.
const noFiles = () => false;

const noPicker = () => {
  // Nothing to open.
};

/**
 * The draft's attachments and the actions on them. It works with or without `attachments` on
 * the root: without it there are no uploads, `uploads` is `null`, and the file actions do
 * nothing, but host references can still be attached.
 */
const useComposerAttachments = () => {
  const files = useFiles();
  const controls = useControls();
  const editor = useEditorInstance();
  const readOnly = useEditorReadOnly(editor);
  const dropzone = useOptionalDropzone();

  const drafted = useEditorState({
    editor,
    selector: () => (editor ? readEditorAttachments(editor.state.doc) : none),
  });

  const disabled = dropzone?.disabled ?? (readOnly || !editor);

  return {
    disabled,
    attachments: sendOrder(controls.attached, drafted ?? none),
    uploads: files?.manager.uploads ?? null,
    rejected: files?.intake.rejected ?? [],

    addFiles: dropzone?.addFiles ?? noFiles,
    openPicker: dropzone?.open ?? noPicker,
    /**
     * Attaches a reference to the draft, last in order, as one Undo step. A host reference must
     * be listed in the root's `context`, or the draft cannot be sent.
     */
    attach: (reference: EditorReference) =>
      !disabled && runEditorCommand(editor, attachEditorReference(reference)),
    /**
     * Removes a reference from the next send: from the draft with every mention of it, and from
     * the host's `attached` references until they change.
     */
    remove: (reference: EditorReference) => {
      if (disabled) {
        return false;
      }

      controls.dismiss(reference);

      return runEditorCommand(editor, detachEditorReference(reference));
    },
    retry: (id: string) => {
      if (!disabled) {
        files?.manager.uploads.retry(id);
      }
    },
  };
};

export { useComposerAttachments };
