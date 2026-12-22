import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import type { RefObject } from "react";

import type { AttachmentManager } from "#attachment-manager/core";
import { readEditorReferences } from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";
import { useStableCallback } from "#internal/use-stable-callback";

import type { ComposerUpload } from "./controls";
import type { ComposerDraft } from "./core";
import { followReferences, ownDraft } from "./follow";
import { readDocument, replaceDraft } from "./recall";

const noReferences: readonly EditorReference[] = [];

/** Whether a draft holds nothing the reader could lose. */
const isEmptyDraft = (doc: Node) =>
  doc.textContent.trim() === "" && readEditorReferences(doc).length === 0;

interface DraftLoaderOptions<Result> {
  manager?: AttachmentManager<Result>;
  /** The host's references, which stay at the start of whatever is loaded. */
  attached: readonly EditorReference[];
  /** The number of edits so far. A stored draft only replaces a draft without any. */
  revisionRef: RefObject<number>;
  /** Set while a stored draft goes in, which is not an edit to report. */
  restoringRef: RefObject<boolean>;
}

/** The two ways a host puts a draft in the editor: a stored one on mount, and one to edit. */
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

  const load = useStableCallback(
    (
      editor: Editor,
      draft: ComposerDraft,
      uploads: readonly ComposerUpload[] = []
    ) => {
      const doc = readDocument(editor.schema, draft.document);

      if (!doc || !isEmptyDraft(ownDraft(editor.state))) {
        return false;
      }

      for (const { id, file, result } of uploads) {
        // SAFETY: the host gives back a result that its own upload handler returned.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        manager?.uploads.adopt(id, file, result as Result);
      }

      // The host's references leave with the empty draft and lead the loaded one.
      followReferences(editor, noReferences);
      editor.view.dispatch(replaceDraft(editor.state.tr, doc));
      followReferences(editor, attached);
      editor.commands.focus();

      return true;
    }
  );

  return { restore, load };
};

export { useDraftLoader, isEmptyDraft, noReferences };
