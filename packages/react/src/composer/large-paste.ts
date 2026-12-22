import type { Editor } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection } from "@tiptap/pm/state";
import { useMemo, useRef, useState } from "react";

import { checkFiles } from "#dropzone/core";
import type { FileRules } from "#dropzone/core";
import type { useEditorAttachments } from "#editor/attachments";
import { isEditorEditable } from "#editor/core";
import { readEditorReference, referenceNodeName } from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";

interface LargePaste {
  /** Text of at least this many characters becomes a file. */
  minLength: number;
  /** Names the draft's nth pasted file, from 1. Its extension must pass `accept`. */
  fileName?: (index: number) => string;
}

interface PastedText {
  reference: EditorReference;
  text: string;
}

const defaultFileName = (index: number) =>
  index === 1 ? "Pasted text.txt" : `Pasted text ${String(index)}.txt`;

const positionOf = (editor: Editor, { id, scope }: EditorReference) => {
  let found: number | null = null;

  editor.state.doc.descendants((node, position) => {
    const reference =
      node.type.name === referenceNodeName
        ? readEditorReference(node.attrs)
        : null;

    if (reference?.id === id && reference.scope === scope) {
      found ??= position;
    }

    return found === null;
  });

  return found;
};

/** Turns a long paste into a text file of the draft, and back into its text on request. */
const useLargePaste = (
  attach: ReturnType<typeof useEditorAttachments>["attach"],
  options: (FileRules & { largePaste?: LargePaste }) | undefined
) => {
  const [pasted, setPasted] = useState<PastedText | null>(null);
  const count = useRef(0);
  const { accept, maxFiles, maxSize, largePaste } = options ?? {};
  const { minLength = Infinity, fileName = defaultFileName } = largePaste ?? {};

  return useMemo(
    () => ({
      pasted,
      onText(text: string, { editor }: { editor: Editor }) {
        if (text.length < minLength) {
          return false;
        }

        const file = new File([text], fileName(count.current + 1), {
          type: "text/plain",
        });

        const checked = checkFiles([file], { accept, maxFiles, maxSize });

        // A file the draft does not take stays text, so nothing pasted is lost.
        if (checked.accepted.length === 0) {
          return false;
        }

        const [reference] = attach(editor, checked.accepted, checked);

        if (!reference) {
          return false;
        }

        count.current += 1;
        setPasted({ reference, text });

        return true;
      },
      insertText(editor: Editor | null) {
        const position =
          pasted && isEditorEditable(editor)
            ? positionOf(editor, pasted.reference)
            : null;

        if (!pasted || !editor || position === null) {
          return false;
        }

        const { state, view } = editor;
        view.dispatch(
          closeHistory(state.tr).setSelection(
            NodeSelection.create(state.doc, position)
          )
        );
        setPasted(null);
        view.focus();

        // A plain paste: the text as it was copied, which is never made a file again.
        return view.pasteText(pasted.text);
      },
      reset() {
        count.current = 0;
        setPasted(null);
      },
    }),
    [pasted, attach, accept, maxFiles, maxSize, minLength, fileName]
  );
};

export { useLargePaste };

export type { LargePaste };
