import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { createContext, use, useSyncExternalStore } from "react";

import { useEditorInstance } from "#editor/context";
import { isEditorEditable, runEditorCommand } from "#editor/core";
import { insertEditorQuote } from "#editor/quote";
import { insertEditorReference } from "#editor/reference/commands";
import { readEditorReference, referenceNodeName } from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";
import type { EditorSuggestionSources } from "#editor/suggestion/source";
import { missingContext } from "#internal/dom";

import { decideComposerAction } from "./action";
import type { ComposerAvailability } from "./action";
import { useFiles, useFileBlocker } from "./attachments";
import { canSubmit } from "./core";
import type {
  createComposerDelivery,
  ComposerDraft,
  ComposerMessage,
} from "./core";
import { followedPositions } from "./follow";
import type { ComposerKeyHandler } from "./keys";
import { useReferenceSources } from "./references";
import type {
  ComposerExchange,
  ComposerHeldDraft,
  ComposerUpload,
} from "./stash";
import type { ComposerRootSession } from "./use-session";

interface Controls {
  delivery: ReturnType<typeof createComposerDelivery>;
  submit: (editor: Editor, intent?: "steer") => void;
  snapshot: (editor: Editor) => ComposerMessage<unknown>;
  load: (
    editor: Editor,
    draft: ComposerDraft,
    uploads?: readonly ComposerUpload[]
  ) => boolean;
  exchange: (
    editor: Editor,
    next: ComposerHeldDraft | null
  ) => ComposerExchange | null;
  registerKeys: (handler: ComposerKeyHandler) => () => void;
  session: ComposerRootSession | null;
  blocked: boolean;
  scopeKey: string;
  validateEmpty: boolean;
  allowAttachmentsOnly: boolean;
  sources: EditorSuggestionSources;
  context?: readonly EditorReference[];
}

const Context = createContext<Controls | null>(null);

const useControls = () =>
  use(Context) ?? missingContext("Composer parts", "<Composer.Root>");

const useComposerScopeKey = () => useControls().scopeKey;

/** The session of the root around it, or `null` for a composer without a chat. */
const useComposerRootSession = () => useControls().session;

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
  const { submit, delivery, snapshot, load, exchange } = useControls();

  return {
    /**
     * Sends the draft, as the submit key does. Pass `intent: "steer"` to ask the
     * host to give it to the reply that is running, instead of what the root's `intent` asks.
     */
    submit: (options?: { intent?: "steer" }) => {
      if (editor) {
        submit(editor, options?.intent);
      }
    },
    snapshot: () => (editor ? snapshot(editor) : null),
    /**
     * Puts a draft in an empty composer, such as a queued prompt to edit, with the files it
     * references. Returns `false` and changes nothing while there is unsent text.
     */
    load: (draft: ComposerDraft, uploads?: readonly ComposerUpload[]) =>
      isEditorEditable(editor) && load(editor, draft, uploads),
    /**
     * Takes the draft out and puts `next` in, or leaves the composer empty with `null`. `held` is
     * what it took out, with its files. Returns `null` and changes nothing when the draft is
     * being sent or has a file that is not uploaded. The next draft has its own Undo history.
     */
    exchange: (next: ComposerHeldDraft | null) =>
      isEditorEditable(editor) && canSubmit(delivery.getSnapshot())
        ? exchange(editor, next)
        : null,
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

/*
 * Text or a mention makes a draft sendable. An upload, a reference in the composer's own scope,
 * does alone only with `allowFiles`, and without a manager to hold it is missing. The host's
 * references, such as the image open in a lightbox, never count: the reader has written nothing.
 */
const contentState = (
  editor: Editor | null,
  allowFiles: boolean,
  scopeKey: string,
  hasUploads: boolean
) => {
  if (!isEditorEditable(editor)) {
    return "readonly";
  }

  const { doc } = editor.state;
  const followed = followedPositions(editor.state);
  let missing = false;
  let own = false;

  doc.descendants((node, position) => {
    const reference =
      node.type.name === referenceNodeName
        ? readEditorReference(node.attrs)
        : null;

    const upload = reference?.scope === scopeKey;

    missing ||= upload && !hasUploads;
    own ||=
      reference !== null && !followed.has(position) && (allowFiles || !upload);
  });

  if (missing) {
    return "missing-attachment";
  }

  return doc.textContent.trim() || own ? "ready" : "empty";
};

type FileBlocker = ReturnType<typeof useFileBlocker>;

const availability = (
  content: ReturnType<typeof contentState>,
  blocked: boolean,
  file: FileBlocker,
  status: ReturnType<typeof useComposerSubmission>
): ComposerAvailability => {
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
  const { blocked, allowAttachmentsOnly, scopeKey } = useControls();
  const manager = useFiles()?.manager;
  const file = useFileBlocker(manager);
  const state = useComposerSubmission();

  const editor = useEditorInstance();

  const content = useEditorState({
    editor,
    selector: () =>
      contentState(editor, allowAttachmentsOnly, scopeKey, Boolean(manager)),
  });

  return availability(content ?? "readonly", blocked, file, state);
};

const useComposerCanSubmit = () => useComposerAvailability() === "ready";

/**
 * What the submit button does now, whether it can, and how to do it. It follows the root's session,
 * the queue and the draft, so a control of your own never disagrees with `Composer.Submit`.
 */
const useComposerAction = () => {
  const { session, validateEmpty } = useControls();
  const { submit } = useComposerActions();

  const { action, reason } = decideComposerAction(
    session,
    useComposerAvailability()
  );

  // Sending nothing asks the host's form to say what is missing.
  const validates = validateEmpty && action === "send" && reason === "empty";

  return {
    action,
    /** Why the action cannot run, or `null`. */
    reason: validates ? null : reason,
    disabled: reason !== null && !validates,
    /** What the chat is doing, or `null` for a composer without a session. */
    phase: session?.phase ?? null,
    run: () => {
      if (action === "stop") {
        session?.stop();
      } else if (action === "resume") {
        session?.resume();
      } else {
        submit();
      }
    },
  };
};

const useComposerSuggestions = () => {
  const { sources, context, scopeKey } = useControls();

  return { scopeKey, sources: useReferenceSources(sources, context) };
};

export {
  Context,
  availability,
  contentState,
  useControls,
  useComposerAction,
  useComposerAvailability,
  useComposerActions,
  useComposerRootSession,
  useComposerCanSubmit,
  useComposerSuggestions,
  useComposerScopeKey,
  useComposerSubmission,
};
