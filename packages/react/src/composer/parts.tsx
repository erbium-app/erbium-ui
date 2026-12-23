import { Button } from "@base-ui/react/button";
import type { Content, Editor } from "@tiptap/core";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentProps, MouseEvent, ReactNode, RefObject } from "react";

import { useAttachmentManager } from "#attachment-manager/client";
import type {
  AttachmentManager,
  AttachmentManagerOptions,
} from "#attachment-manager/core";
import { DropzoneTrigger } from "#dropzone/parts";
import { useEditorInstance } from "#editor/context";
import { ManagedEditorRoot, EditorRootContent } from "#editor/parts";
import type { EditorRootProps } from "#editor/parts";
import { createComposerExtensions } from "#editor/presets/composer";
import type { ComposerPresetOptions } from "#editor/presets/composer";
import { restoreEditorReferences } from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";
import { createEditorReferenceExtensions } from "#editor/reference/node";
import type { EditorReferenceOptions } from "#editor/reference/node";
import { EditorSuggestionMenuRoot } from "#editor/suggestion/parts";
import { createRandomId } from "#internal/random-id";
import { useStableCallback } from "#internal/use-stable-callback";

import { decideComposerAction, isComposerPhaseBusy } from "./action";
import { Files, ComposerZone, useDraftFiles } from "./attachments";
import type { ComposerFiles } from "./attachments";
import {
  Context,
  availability,
  contentState,
  useControls,
  useComposerAction,
  useComposerSuggestions,
} from "./controls";
import {
  acceptSubmission,
  createComposerDelivery,
  createComposerDraft,
} from "./core";
import type {
  ComposerDraft,
  ComposerMessage,
  ComposerRequest,
  ComposerReceipt,
} from "./core";
import {
  followExtension,
  followReferences,
  isFollowTransaction,
  ownDraft,
} from "./follow";
import { createComposerKeys, useComposerKeys } from "./keys";
import { isEmptyDraft, noReferences, toDraft, useDraftLoader } from "./load";
import { captureMessage } from "./message";
import { composeComposerPlugins } from "./plugins";
import type { ComposerPlugin } from "./plugins";
import { createRecall, isRecallTransaction } from "./recall";
import type { ComposerSession } from "./use-session";

type StoredDraft = ComposerDraft | null;

/** What the composer itself asks of a host: a new turn, or a word to the reply that is running. */
type ComposerIntent = "send" | "steer";

type ComposerRootProps<Data = undefined, Intent = "send", Result = unknown> = {
  children: ReactNode;
  scopeKey: string;
  label: string;
  className?: string;
  defaultValue?: Content;
  data?: Data;
  intent?: Intent;
  plugins?: readonly ComposerPlugin[];
  /**
   * The host's references the draft may point at, such as images earlier in the chat. They are
   * offered in `@` suggestions, and the draft may mention or attach them.
   */
  context?: readonly EditorReference[];
  /**
   * The host's references attached for as long as they are passed, such as the image open in a
   * lightbox. Each shows as a reference at the start of the draft, or in place of the one it
   * replaces, and goes with a send. They never enter Undo or a stored draft, and alone they do
   * not make a draft sendable. Deleting one keeps it out until the list changes.
   */
  attached?: readonly EditorReference[];
  attachments?: ComposerFiles<Result>;
  /**
   * Drafts sent before, oldest first, such as the chat's prompts. Up in an empty draft recalls
   * the latest and then earlier ones, and Down returns. A file whose upload is gone reads as its
   * name. By default, the drafts sent since the composer mounted; pass `[]` for none.
   */
  history?: readonly ComposerDraft[];
  /** The keys that send. It can change at any time, without resetting the draft. */
  submitOn?: "enter" | "mod-enter";
  taskItem?: ComposerPresetOptions["taskItem"];
  referenceView?: EditorReferenceOptions;
  readOnly?: boolean;
  blocked?: boolean;
  allowAttachmentsOnly?: boolean;
  onDocumentChange?: EditorRootProps["onDocumentChange"];
  onClear?: () => void;
  onEmpty?: () => void;
  /**
   * Supplies a stored draft once per scope, after the editor mounts and never on the server.
   * Parse storage with `readComposerDraft`. A draft the schema can read replaces the content
   * while the reader has not edited it; anything else, a throw or a rejection does nothing.
   */
  restoreDraft?: () => StoredDraft | Promise<StoredDraft>;
  /**
   * The draft after each edit, or `null` once it is empty or an accepted send clears it. A
   * rejected or uncertain send keeps it. Restoring, and browsing `history` without an edit, do
   * not report back.
   */
  onDraftChange?: (draft: ComposerDraft | null) => void;
  /**
   * The chat this composer writes to, from `useComposerSession`. It decides what the submit
   * button does, and takes what is submitted unless `onSubmit` or `delivery` does.
   */
  session?: ComposerSession<ComposerMessage<Data | undefined, Result>>;
} & (
  | {
      session: ComposerSession<ComposerMessage<Data | undefined, Result>>;
      onSubmit?: never;
      delivery?: never;
    }
  | {
      /** `intent` is the root's, unless a shortcut or `submit({ intent })` asked for another. */
      onSubmit: (
        message: ComposerMessage<Data | undefined, Result>,
        details: { intent: Intent | ComposerIntent }
      ) => void | Promise<void>;
      delivery?: never;
    }
  | {
      onSubmit?: never;
      delivery: {
        submit: (
          request: ComposerRequest<
            Data | undefined,
            Intent | ComposerIntent,
            Result
          >
        ) => ComposerReceipt | Promise<ComposerReceipt>;
      };
    }
);

const Suggestions = ({ children }: { children: ReactNode }) => (
  <EditorSuggestionMenuRoot {...useComposerSuggestions()}>
    {children}
  </EditorSuggestionMenuRoot>
);

/** Keeps the focus in the draft: a pointer never takes it, and a key press gives it back. */
const useDraftFocus = () => {
  const editor = useEditorInstance();

  return {
    onMouseDown: (event: MouseEvent) => {
      event.preventDefault();
    },
    // Pressed from the keyboard, the button is about to change or leave under the focus.
    returnFocus: (event: MouseEvent) => {
      if (event.detail === 0) {
        editor?.view.focus();
      }
    },
  };
};

/**
 * The composer's one action: it sends, queues, answers, stops or resumes, as the session and the
 * draft need. `data-action` names it. Read `useComposerAction` to label it.
 */
const Submit = ({
  disabled,
  onClick,
  onMouseDown,
  ...props
}: ComponentProps<typeof Button>) => {
  const { action, disabled: unavailable, run } = useComposerAction();
  const focus = useDraftFocus();

  return (
    <Button
      data-action={action}
      {...props}
      disabled={disabled === true || unavailable}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        focus.onMouseDown(event);
      }}
      onClick={(event) => {
        onClick?.(event);

        // The second half of a double click on Send lands on Stop, and never meant it.
        const stray = action === "stop" && event.detail > 1;

        if (!event.defaultPrevented && !stray) {
          focus.returnFocus(event);
          run();
        }
      }}
    />
  );
};

/**
 * Stops the reply while the submit button does something else with the draft. The rest of the time
 * it renders nothing, as the submit button is Stop itself or there is no reply. With `keepMounted`
 * it stays in the page then, inert and marked `data-hidden`, so it can move in and out.
 */
const Stop = ({
  keepMounted = false,
  onClick,
  onMouseDown,
  ...props
}: ComponentProps<typeof Button> & { keepMounted?: boolean }) => {
  const { session } = useControls();
  const { action } = useComposerAction();
  const focus = useDraftFocus();

  if (session?.canStop !== true) {
    return null;
  }

  const hidden = !isComposerPhaseBusy(session.phase) || action === "stop";

  if (hidden && !keepMounted) {
    return null;
  }

  return (
    <Button
      {...props}
      {...(hidden && { "aria-hidden": true, "data-hidden": "", inert: true })}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        focus.onMouseDown(event);
      }}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          focus.returnFocus(event);
          session.stop();
        }
      }}
    />
  );
};

const noPlugins: readonly ComposerPlugin[] = [];

/*
 * Keeps the host's references in the draft while they are passed. Render it after the parts, so
 * the ones that follow the document have subscribed when it changes.
 */
const FollowAttached = ({
  references,
  editorRef,
}: {
  references: readonly EditorReference[];
  editorRef: RefObject<Editor | null>;
}) => {
  const editor = useEditorInstance();

  useLayoutEffect(() => {
    editorRef.current = editor;
  }, [editor, editorRef]);

  useEffect(() => {
    if (editor) {
      followReferences(editor, references);
    }
  }, [editor, references]);

  return null;
};

/*
 * An accepted send starts the next draft in a new editor. It takes over the focus of the one
 * before, so the arrows and shortcuts go on working and never reach the browser instead.
 */
const KeepFocus = ({ heldRef }: { heldRef: RefObject<boolean> }) => {
  const editor = useEditorInstance();

  useEffect(() => {
    if (editor && heldRef.current) {
      heldRef.current = false;
      editor.commands.focus();
    }
  }, [editor, heldRef]);

  return null;
};

// Runs before the mounted editor paints, so a stored draft never flashes the empty state.
const RestoreDraft = ({
  read,
  apply,
}: {
  read: () => StoredDraft | Promise<StoredDraft>;
  apply: (editor: Editor, draft: StoredDraft) => void;
}) => {
  const editor = useEditorInstance();
  const load = useEffectEvent(read);

  useLayoutEffect(() => {
    let live = true;

    const settle = async (pending: Promise<StoredDraft>) => {
      try {
        const draft = await pending;

        if (live && editor) {
          apply(editor, draft);
        }
      } catch {
        // Storage that fails leaves the draft as it is.
      }
    };

    if (editor) {
      try {
        const value = load();

        if (value instanceof Promise) {
          void settle(value);
        } else {
          apply(editor, value);
        }
      } catch {
        // Storage that fails leaves the draft as it is.
      }
    }

    return () => {
      live = false;
    };
  }, [editor, apply]);

  return null;
};

/** Stops the reply with Escape, after an open menu, which closes with the first press. */
const StopWithEscape = () => {
  const { session } = useControls();

  useComposerKeys((event) => {
    const stops =
      event.key === "Escape" &&
      session !== null &&
      session.canStop &&
      isComposerPhaseBusy(session.phase);

    if (stops && !event.repeat) {
      session.stop();
    }

    return stops;
  });

  return null;
};

/** Where a submitted draft goes: to the host's own handler, or else to the session. */
const senderOf = <Data, Intent, Result>(
  props: ComposerRootProps<Data, Intent, Result>,
  asked: "steer" | undefined
): ((
  request: ComposerRequest<Data | undefined, Intent | ComposerIntent, Result>
) => ComposerReceipt | Promise<ComposerReceipt>) => {
  if (props.delivery) {
    return props.delivery.submit;
  }

  if (props.onSubmit) {
    return acceptSubmission(props.onSubmit);
  }

  const { submit } = props.session;

  return async ({ snapshot, operationId }) =>
    await submit(snapshot, { intent: asked, operationId });
};

const Draft = <Data, Intent, Result>(
  props: ComposerRootProps<Data, Intent, Result> & {
    manager?: AttachmentManager<Result>;
  }
) => {
  const {
    manager,
    scopeKey,
    children,
    label,
    defaultValue,
    readOnly = false,
    blocked = false,
    allowAttachmentsOnly = false,
    onDocumentChange,
    onClear,
    onDraftChange,
    restoreDraft,
    intent,
    data,
    plugins = noPlugins,
    context,
    attached = noReferences,
    history,
    submitOn,
    taskItem,
    referenceView,
    session = null,
  } = props;

  const { preset, sources } = useMemo(
    () => composeComposerPlugins(plugins),
    [plugins]
  );

  const files = useDraftFiles(manager, props.attachments);

  const editorRef = useRef<Editor | null>(null);
  const focused = useRef(false);
  const sent = useRef<ComposerDraft[]>([]);

  const delivery = useMemo(() => createComposerDelivery(), []);
  const keys = useMemo(() => createComposerKeys(), []);
  const [generation, setGeneration] = useState(0);
  const revision = useRef(0);
  const restoring = useRef(false);
  useEffect(() => delivery.dispose, [delivery]);

  const { restore, load, exchange } = useDraftLoader({
    manager,
    attached,
    revisionRef: revision,
    restoringRef: restoring,
  });

  const snapshot = useStableCallback((editor: Editor) =>
    captureMessage(
      editor,
      scopeKey,
      revision.current,
      data,
      manager,
      preset.extensions
    )
  );

  const clear = useStableCallback(
    (editor: Editor, stamp: number, payload: Data | undefined) => {
      if (
        revision.current === stamp &&
        data === payload &&
        !editor.isDestroyed
      ) {
        focused.current = editor.view.hasFocus();
        manager?.clear();
        files?.intake.reset();
        files?.paste.reset();
        setGeneration((value) => value + 1);
        onDraftChange?.(null);
        onClear?.();
      }
    }
  );

  const submit = useStableCallback((editor: Editor, asked?: "steer") => {
    const available = availability(
      contentState(editor, allowAttachmentsOnly, scopeKey, Boolean(manager)),
      blocked || readOnly,
      manager?.blockers()[0]?.status,
      delivery.getSnapshot()
    );

    const { action, reason } = decideComposerAction(session, available);

    if (action === "send" && reason === "empty") {
      props.onEmpty?.();
    }

    // Enter never stops a reply or lets the queue go on: only the button and Escape do.
    if (reason !== null || action === "stop" || action === "resume") {
      return;
    }

    const operationId = createRandomId();
    let message: ComposerMessage<Data | undefined, Result>;

    try {
      message = snapshot(editor);
    } catch {
      delivery.reject(
        operationId,
        "The draft contains an unavailable or invalid reference."
      );

      return;
    }

    void delivery.submit(
      { operationId, snapshot: message, intent: asked ?? intent ?? "send" },
      senderOf(props, asked),
      () => {
        sent.current.push(createComposerDraft(message.document));
        clear(editor, message.revision, data);
      }
    );
  });

  const paste = useStableCallback(
    (batch: readonly File[], details: { editor: Editor }) =>
      files?.intake.clipboard.onFiles(batch, details) ?? false
  );

  const pasteText = useStableCallback(
    (text: string, details: { editor: Editor }) =>
      files?.paste.onText(text, details) ?? false
  );

  // Read on each press, so a changed preference keeps the draft and its history.
  const shortcut = useStableCallback(() => submitOn);

  // Read on each press. An upload the draft let go of cannot be sent again, so it becomes text.
  const readHistory = useStableCallback(() =>
    (history ?? sent.current).map(({ document }) =>
      restoreEditorReferences(
        document,
        ({ scope, id }) =>
          scope !== scopeKey || manager?.uploads.get(id) !== undefined
      )
    )
  );

  const detached = useStableCallback((editor: Editor, change: () => void) => {
    followReferences(editor, noReferences);
    change();
    followReferences(editor, attached);
  });

  const uploads = Boolean(files);

  const extensions = useMemo(
    () =>
      createComposerExtensions({
        ...preset,
        submitOn: shortcut,
        taskItem,
        onSubmit: submit,
        clipboard: uploads ? { onFiles: paste, onText: pasteText } : undefined,
        extensions: [
          ...createEditorReferenceExtensions(referenceView),
          followExtension,
          keys.extension,
          createRecall({
            history: readHistory,
            isEmpty: (state) => isEmptyDraft(ownDraft(state)),
            detached,
          }),
          ...(preset.extensions ?? []),
        ],
      }),
    [
      preset,
      shortcut,
      taskItem,
      submit,
      uploads,
      paste,
      pasteText,
      referenceView,
      keys,
      readHistory,
      detached,
    ]
  );

  const validateEmpty = Boolean(props.onEmpty);

  const controls = useMemo(
    () => ({
      delivery,
      session,
      validateEmpty,
      scopeKey,
      submit,
      snapshot,
      load,
      exchange,
      allowAttachmentsOnly,
      sources,
      context,
      blocked: blocked || readOnly,
      registerKeys: keys.register,
    }),
    [
      delivery,
      validateEmpty,
      scopeKey,
      submit,
      snapshot,
      load,
      exchange,
      keys,
      allowAttachmentsOnly,
      blocked,
      readOnly,
      sources,
      context,
      session,
    ]
  );

  return (
    <Context value={controls}>
      <ManagedEditorRoot
        resetKey={generation}
        className={props.className}
        extensions={extensions}
        label={label}
        defaultValue={generation === 0 ? defaultValue : undefined}
        readOnly={readOnly}
        onDocumentChange={(doc, details) => {
          files?.intake.onDocumentChange(doc);

          // Following the host, as when a lightbox pages, is not the reader's edit.
          const followed = [
            details.transaction,
            ...details.appendedTransactions,
          ].every(isFollowTransaction);

          if (!followed) {
            revision.current += 1;
          }

          const state = editorRef.current?.state;

          const reported =
            !followed &&
            !restoring.current &&
            !isRecallTransaction(details.transaction);

          if (onDraftChange && reported && state) {
            const own = ownDraft(state);

            onDraftChange(isEmptyDraft(own) ? null : toDraft(own));
          }

          onDocumentChange?.(doc, details);
        }}
      >
        {restoreDraft && generation === 0 ? (
          <RestoreDraft read={restoreDraft} apply={restore} />
        ) : null}
        <Files value={files}>
          {files ? <ComposerZone>{children}</ComposerZone> : children}
        </Files>
        <FollowAttached references={attached} editorRef={editorRef} />
        <KeepFocus heldRef={focused} />
        <StopWithEscape />
      </ManagedEditorRoot>
    </Context>
  );
};

const ManagedDraft = <Data, Intent, Result>(
  props: ComposerRootProps<Data, Intent, Result> & {
    attachments: Omit<AttachmentManagerOptions<Result>, "scope">;
  }
) => {
  const manager = useAttachmentManager({
    ...props.attachments,
    scope: props.scopeKey,
  });

  return <Draft {...props} manager={manager} />;
};

const ComposerRoot = <Data = undefined, Intent = "send", Result = unknown>(
  props: ComposerRootProps<Data, Intent, Result>
) => {
  const { scopeKey, attachments } = props;

  if (attachments && !attachments.manager) {
    return <ManagedDraft key={scopeKey} {...props} attachments={attachments} />;
  }

  const manager = attachments?.manager;

  if (manager && manager.scope !== scopeKey) {
    throw new Error(
      "The attachment manager must belong to this composer scope."
    );
  }

  return <Draft key={scopeKey} {...props} manager={manager} />;
};

const Composer = {
  Root: ComposerRoot,
  Input: EditorRootContent,
  Attach: DropzoneTrigger,
  Submit,
  Stop,
  Suggestions,
};

export { Composer };

export type { ComposerIntent, ComposerRootProps };
