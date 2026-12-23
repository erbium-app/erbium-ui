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
import { adoptFollowed } from "./follow";

const none: readonly EditorReference[] = [];

// Without `attachments` on the root there is no dropzone to take files.
const noFiles = () => false;

const noPicker = () => {
  // Nothing to open.
};

// Opening the picker does not need to subscribe to every change in the document.
const useComposerPicker = () => {
  const files = useFiles();
  const editor = useEditorInstance();
  const readOnly = useEditorReadOnly(editor);
  const zone = useOptionalDropzone();
  const dropzone = files ? zone : null;

  const disabled = dropzone?.disabled ?? (readOnly || !editor);

  return { editor, files, dropzone, disabled };
};

/**
 * The draft's attachments, the references in its text, and the actions on them. It works with or
 * without `attachments` on the root: without it there are no uploads, `uploads` is `null`, and
 * the file actions do nothing, but host references can still be attached.
 */
const useComposerAttachments = () => {
  const { editor, files, dropzone, disabled } = useComposerPicker();

  const drafted = useEditorState({
    editor,
    selector: () => (editor ? readEditorAttachments(editor.state.doc) : none),
  });

  const paste = files?.paste;
  const pasted = paste?.pasted;

  return {
    disabled,
    attachments: drafted ?? none,
    uploads: files?.manager.uploads ?? null,
    rejected: files?.intake.rejected ?? [],

    /**
     * The long paste attached last with `largePaste`, while it is in the draft. `insertText` puts
     * its text there instead, as one Undo step.
     */
    pasted:
      paste &&
      pasted &&
      drafted?.some(({ id }) => id === pasted.reference.id) === true
        ? {
            reference: pasted.reference,
            insertText: () => !disabled && paste.insertText(editor),
          }
        : null,

    addFiles: dropzone?.addFiles ?? noFiles,
    openPicker: dropzone?.open ?? noPicker,
    /**
     * Attaches a reference to the draft at the caret, as one Undo step. One the host shows, such
     * as the open image, becomes the reader's where it stands. Already there, nothing.
     */
    attach: (reference: EditorReference) =>
      !disabled &&
      ((editor !== null && adoptFollowed(editor, reference)) ||
        runEditorCommand(editor, attachEditorReference(reference))),
    /** Removes every reference to a resource from the draft, as one Undo step. */
    remove: (reference: EditorReference) =>
      !disabled && runEditorCommand(editor, detachEditorReference(reference)),
    retry: (id: string) => {
      if (!disabled) {
        files?.manager.uploads.retry(id);
      }
    },
  };
};

export { useComposerAttachments, useComposerPicker };
