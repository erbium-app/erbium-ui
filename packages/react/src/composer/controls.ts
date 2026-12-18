import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { createContext, use, useSyncExternalStore } from "react";

import { useEditorInstance } from "#editor/context";
import { isEditorEditable, runEditorCommand } from "#editor/core";
import { insertEditorQuote } from "#editor/quote";
import { insertEditorReference } from "#editor/reference/commands";
import {
  editorReferenceKey,
  readEditorAttachments,
  readEditorReferences,
} from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";
import type { EditorSuggestionSources } from "#editor/suggestion/source";
import { missingContext } from "#internal/dom";

import { useFiles, useFileBlocker } from "./attachments";
import { canSubmit } from "./core";
import type { createComposerDelivery, ComposerMessage } from "./core";
import { useReferenceSources } from "./references";

interface Controls {
  delivery: ReturnType<typeof createComposerDelivery>;
  submit: (editor: Editor) => void;
  snapshot: (editor: Editor) => ComposerMessage<unknown>;
  blocked: boolean;
  scopeKey: string;
  validateEmpty: boolean;
  allowAttachmentsOnly: boolean;
  sources: EditorSuggestionSources;
  context?: readonly EditorReference[];
  /** The host's attached references the reader has not removed. */
  attached: readonly EditorReference[];
  /** Keys of the host references the draft may attach: `context` and `attached`. */
  hosted: ReadonlySet<string>;
  /** Hides one of the host's attached references until they change. */
  dismiss: (reference: EditorReference) => void;
}

const Context = createContext<Controls | null>(null);

const useControls = () =>
  use(Context) ?? missingContext("Composer parts", "<Composer.Root>");

const useComposerScopeKey = () => useControls().scopeKey;

const useComposerSubmission = () => {
  const { delivery } = useControls();

  return useSyncExternalStore(
    delivery.subscribe,
    delivery.getSnapshot,
    delivery.getSnapshot
  );
};

const useComposerActions = () => {
  const editor = useEditorInstance();
  const { submit, delivery, snapshot } = useControls();

  return {
    submit: () => {
      if (editor) {
        submit(editor);
      }
    },
    snapshot: () => (editor ? snapshot(editor) : null),
    reconcile: delivery.reconcile,
    focus: () => editor?.commands.focus(),
    insertText: (text: string) =>
      isEditorEditable(editor) &&
      text.length > 0 &&
      editor.commands.insertContent({ type: "text", text }),
    insertReference: (reference: EditorReference) =>
      runEditorCommand(editor, insertEditorReference(reference)),
    /**
     * Quotes text, such as a selection from a message, at the end of the draft, with the caret
     * on a new line below it. It is its own Undo step and focuses the draft.
     */
    quote: (text: string) => runEditorCommand(editor, insertEditorQuote(text)),
  };
};

const contentState = (
  editor: Editor | null,
  allowFiles: boolean,
  scopeKey: string | undefined,
  hosted: ReadonlySet<string>
) => {
  if (!isEditorEditable(editor)) {
    return "readonly";
  }

  const { doc } = editor.state;

  const attached = readEditorAttachments(doc);

  // Uploads belong to the composer's scope; anything else is the host's, and it must vouch for it.
  if (
    attached.some(
      (item) => item.scope !== scopeKey && !hosted.has(editorReferenceKey(item))
    )
  ) {
    return "missing-attachment";
  }

  if (
    doc.textContent.trim() ||
    readEditorReferences(doc).length ||
    (allowFiles && attached.length)
  ) {
    return "ready";
  }

  return "empty";
};

type FileBlocker = ReturnType<typeof useFileBlocker>;

const availability = (
  content: ReturnType<typeof contentState>,
  blocked: boolean,
  file: FileBlocker,
  status: ReturnType<typeof useComposerSubmission>
) => {
  if (!canSubmit(status)) {
    return status.kind === "uncertain" ? "uncertain" : "submitting";
  }

  if (blocked) {
    return "blocked";
  }

  if (file === "pending") {
    return "uploading";
  }

  if (file === "failed") {
    return "upload-failed";
  }

  if (file === "missing") {
    return "missing-attachment";
  }

  return content;
};

const useComposerAvailability = () => {
  const { blocked, allowAttachmentsOnly, hosted } = useControls();
  const manager = useFiles()?.manager;
  const file = useFileBlocker(manager);
  const state = useComposerSubmission();

  const editor = useEditorInstance();

  const content = useEditorState({
    editor,
    selector: () =>
      contentState(editor, allowAttachmentsOnly, manager?.scope, hosted),
  });

  return availability(content ?? "readonly", blocked, file, state);
};

const useComposerCanSubmit = () => useComposerAvailability() === "ready";

const useComposerSuggestions = () => {
  const { sources, context, scopeKey } = useControls();

  return { scopeKey, sources: useReferenceSources(sources, context) };
};

export {
  Context,
  availability,
  contentState,
  useControls,
  useComposerAvailability,
  useComposerActions,
  useComposerCanSubmit,
  useComposerSuggestions,
  useComposerScopeKey,
  useComposerSubmission,
};
