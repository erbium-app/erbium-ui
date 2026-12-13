import type { AttachmentManager } from "@erbium-ui/react/attachment-manager";
import { checkFiles } from "@erbium-ui/react/dropzone";
import type { FileRejection, FileRules } from "@erbium-ui/react/dropzone";
import { runEditorCommand } from "@erbium-ui/react/editor";
import type { useEditorInstance } from "@erbium-ui/react/editor";
import {
  attachEditorReferences,
  readEditorAttachments,
} from "@erbium-ui/react/editor/reference";
import { useMemo, useState } from "react";

type Instance = NonNullable<ReturnType<typeof useEditorInstance>>;

// The editor handles its own clipboard. The surrounding Dropzone handles the picker and page.
// Keep both paths on the same rules and attach each batch in one transaction without focusing.
const useEditorDropzone = (manager: AttachmentManager, rules: FileRules) => {
  const [rejected, setRejected] = useState<string[]>([]);
  const { accept, maxFiles, maxSize } = rules;

  const intake = useMemo(() => {
    const attach = (
      editor: Instance | null,
      files: File[],
      details: { rejected: FileRejection[] }
    ) => {
      if (editor?.isEditable !== true) {
        return;
      }

      const { added, duplicates } = manager.add(files);

      const skipped = [
        ...details.rejected.map(({ file }) => file),
        ...duplicates,
      ];

      if (
        added.length &&
        !runEditorCommand(editor, attachEditorReferences(added), editor.chain())
      ) {
        manager.sync(readEditorAttachments(editor.state.doc));
        skipped.push(...files);
      }

      setRejected(skipped.map((file) => file.name));
    };

    return {
      attach,
      clipboard: {
        onFiles(files: readonly File[], { editor }: { editor: Instance }) {
          const checked = checkFiles(files, { accept, maxFiles, maxSize });
          attach(editor, checked.accepted, checked);

          return true;
        },
      },
      onDocumentChange: (doc: Instance["state"]["doc"]) => {
        manager.sync(readEditorAttachments(doc));
      },
    };
  }, [manager, accept, maxFiles, maxSize]);

  return { ...intake, rejected };
};

export { useEditorDropzone };
