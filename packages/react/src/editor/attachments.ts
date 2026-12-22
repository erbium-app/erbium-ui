import type { Editor } from "@tiptap/core";
import { useMemo, useState } from "react";

import type { AttachmentManager } from "#attachment-manager/core";
import { checkFiles } from "#dropzone/core";
import type { FileRejection, FileRules } from "#dropzone/core";
import { runEditorCommand } from "#editor/core";
import { attachEditorReferences } from "#editor/reference/commands";
import { readEditorAttachments } from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";

const none: readonly EditorReference[] = [];

interface EditorFileRejection {
  file: File;
  reason: FileRejection["reason"] | "duplicate" | "unavailable";
}

// The editor handles its own clipboard. The surrounding Dropzone handles the picker and page.
// Keep both paths on the same rules and attach each batch in one transaction without focusing.
const useEditorAttachments = (
  manager: AttachmentManager | undefined,
  rules: FileRules = {}
) => {
  const [rejected, setRejected] = useState<EditorFileRejection[]>([]);
  const { accept, maxFiles, maxSize } = rules;

  const intake = useMemo(() => {
    const attach = (
      editor: Editor | null,
      files: File[],
      details: { rejected: FileRejection[] }
    ): readonly EditorReference[] => {
      if (!manager || editor?.isEditable !== true) {
        return none;
      }

      const { added, duplicates } = manager.add(files);

      const skipped: EditorFileRejection[] = [
        ...details.rejected,
        ...duplicates.map((file) => ({ file, reason: "duplicate" as const })),
      ];

      if (
        added.length &&
        !runEditorCommand(editor, attachEditorReferences(added), editor.chain())
      ) {
        manager.sync(readEditorAttachments(editor.state.doc));

        const skippedFiles = new Set(duplicates);

        for (const file of files) {
          if (!skippedFiles.has(file)) {
            skipped.push({ file, reason: "unavailable" });
          }
        }

        setRejected(skipped);

        return none;
      }

      setRejected(skipped);

      return added;
    };

    return {
      attach,
      reset: () => {
        setRejected([]);
      },
      clipboard: {
        onFiles(files: readonly File[], { editor }: { editor: Editor }) {
          if (!manager) {
            return false;
          }

          const checked = checkFiles(files, { accept, maxFiles, maxSize });
          attach(editor, checked.accepted, checked);

          return true;
        },
      },
      onDocumentChange: (doc: Editor["state"]["doc"]) => {
        manager?.sync(readEditorAttachments(doc));
      },
    };
  }, [manager, accept, maxFiles, maxSize]);

  return useMemo(() => ({ ...intake, rejected }), [intake, rejected]);
};

export { useEditorAttachments };

export type { EditorFileRejection };
