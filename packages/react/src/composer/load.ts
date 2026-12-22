import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import type { RefObject } from "react";

import type { AttachmentManager } from "#attachment-manager/core";
import {
  editorReferenceText,
  readEditorAttachments,
  readEditorReference,
  readEditorReferences,
  restoreEditorReferences,
} from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";
import { useStableCallback } from "#internal/use-stable-callback";

import { COMPOSER_DRAFT_VERSION, readComposerDraft } from "./core";
import type { ComposerDraft } from "./core";
import { followReferences, ownDraft } from "./follow";
import { readDocument, replaceDraft } from "./recall";
import type { ComposerHeldDraft, ComposerUpload } from "./stash";

const noReferences: readonly EditorReference[] = [];

/** Whether a draft holds nothing the reader could lose. */
const isEmptyDraft = (doc: Node) =>
  doc.textContent.trim() === "" && readEditorReferences(doc).length === 0;

/** A draft's document as it is stored. */
const toDraft = (doc: Node) => {
  const document: unknown = doc.toJSON();

  return readComposerDraft({ version: COMPOSER_DRAFT_VERSION, document });
};

/** A draft on one line, its references by name. */
const lineOf = (doc: Node) =>
  doc
    .textBetween(0, doc.content.size, " ", (node) =>
      editorReferenceText(readEditorReference(node.attrs)?.label)
    )
    .replaceAll(/\s+/gu, " ")
    .trim();

/** The draft's files with their results, or `null` while one cannot be sent. */
const heldUploads = <Result>(
  { document }: ComposerDraft,
  manager: AttachmentManager<Result> | undefined
) => {
  const held: ComposerUpload[] = [];

  for (const { scope, id } of readEditorAttachments(document)) {
    if (scope === manager?.scope) {
      const upload = manager.uploads.get(id);

      if (upload?.status !== "done") {
        return null;
      }

      held.push({ id, file: upload.file, result: upload.result });
    }
  }

  return held;
};

interface DraftLoaderOptions<Result> {
  manager?: AttachmentManager<Result>;
  /** The host's references, which stay at the start of whatever is loaded. */
  attached: readonly EditorReference[];
  /** The number of edits so far. A stored draft only replaces a draft without any. */
  revisionRef: RefObject<number>;
  /** Set while a stored draft goes in, which is not an edit to report. */
  restoringRef: RefObject<boolean>;
}

/** How a host puts a draft in the editor, a stored one on mount or one to edit, and takes it out. */
const useDraftLoader = <Result>({
  manager,
  attached,
  revisionRef,
  restoringRef,
}: DraftLoaderOptions<Result>) => {
  const restore = useStableCallback(
    (editor: Editor, draft: ComposerDraft | null) => {
      if (!draft || revisionRef.current !== 0 || editor.isDestroyed) {
        return;
      }

      const doc = readDocument(editor.schema, draft.document);

      if (doc) {
        restoringRef.current = true;
        editor.chain().setMeta("addToHistory", false).setContent(doc).run();
        restoringRef.current = false;
      }
    }
  );

  // The host's references leave with the old draft and lead the new one.
  const replace = (editor: Editor, doc: Node | null) => {
    followReferences(editor, noReferences);
    editor.view.dispatch(replaceDraft(editor.state.tr, doc));
    followReferences(editor, attached);
    editor.commands.focus();
  };

  const load = useStableCallback(
    (
      editor: Editor,
      draft: ComposerDraft,
      uploads: readonly ComposerUpload[] = []
    ) => {
      if (
        !readDocument(editor.schema, draft.document) ||
        !isEmptyDraft(ownDraft(editor.state))
      ) {
        return false;
      }

      for (const { id, file, result } of uploads) {
        // SAFETY: the host gives back a result that its own upload handler returned.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        manager?.uploads.adopt(id, file, result as Result);
      }

      // A file whose upload is gone, as after a reload, reads as its name.
      const document = manager
        ? restoreEditorReferences(
            draft.document,
            ({ scope, id }) =>
              scope !== manager.scope || manager.uploads.get(id) !== undefined
          )
        : draft.document;

      replace(editor, readDocument(editor.schema, document));

      return true;
    }
  );

  const unload = useStableCallback(
    (editor: Editor): ComposerHeldDraft | null => {
      const doc = ownDraft(editor.state);
      const draft = isEmptyDraft(doc) ? null : toDraft(doc);
      const uploads = draft && heldUploads(draft, manager);

      if (!uploads) {
        return null;
      }

      replace(editor, null);

      return {
        draft,
        uploads,
        text: lineOf(doc),
      };
    }
  );

  return { restore, load, unload };
};

export { toDraft, useDraftLoader, isEmptyDraft, noReferences };
