import type { Editor, Extensions } from "@tiptap/core";

import type { AttachmentManager } from "#attachment-manager/core";
import {
  editorReferenceText,
  readEditorAttachments,
} from "#editor/reference/core";
import { projectEditorReferences } from "#editor/reference/projection";

import type { ComposerMessage } from "./core";

// Read once, before the host can await or edit the draft. Never retain File or blob URLs.
const captureMessage = <Data, Result>(
  editor: Editor,
  scopeKey: string,
  revision: number,
  data: Data,
  manager: AttachmentManager<Result> | undefined,
  extensions?: Extensions
): ComposerMessage<Data, Result> => {
  const document = editor.getJSON();
  const { parts, references } = projectEditorReferences(document, extensions);
  const labels = new Map(references.map((item) => [item.key, item.label]));

  const markdown = parts
    .map((part) =>
      part.type === "text"
        ? part.text
        : editorReferenceText(labels.get(part.key))
    )
    .join("");

  // Every reference is an attachment. An upload carries its result; a host reference has none,
  // as the host already holds it.
  const attachments = readEditorAttachments(document).map((reference) => {
    if (manager?.scope !== reference.scope) {
      return { ...reference, result: null };
    }

    const upload = manager.uploads.get(reference.id);

    if (upload?.status !== "done") {
      throw new Error("An attachment is unavailable.");
    }

    return { ...reference, result: upload.result };
  });

  return {
    scopeKey,
    revision,
    data,
    document,
    markdown,
    parts,
    references,
    attachments,
    text: editor.getText(),
  };
};

export { captureMessage };
