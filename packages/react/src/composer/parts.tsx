import { Button } from "@base-ui/react/button";
import type { Content, Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentProps, ReactNode, RefObject } from "react";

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
import {
  readEditorReferences,
  restoreEditorReferences,
} from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";
import { createEditorReferenceExtensions } from "#editor/reference/node";
import type { EditorReferenceOptions } from "#editor/reference/node";
import { EditorSuggestionMenuRoot } from "#editor/suggestion/parts";
import { createRandomId } from "#internal/random-id";
import { useStableCallback } from "#internal/use-stable-callback";

import { Files, ComposerZone, useDraftFiles } from "./attachments";
import type { ComposerFiles } from "./attachments";
import {
  Context,
  availability,
  contentState,
  useControls,
  useComposerAvailability,
  useComposerActions,
  useComposerSuggestions,
} from "./controls";
import {
  createComposerDelivery,
  acceptSubmission,
  readComposerDraft,
  COMPOSER_DRAFT_VERSION,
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
import { captureMessage } from "./message";
import { composeComposerPlugins } from "./plugins";
import type { ComposerPlugin } from "./plugins";
import { createRecall, isRecallTransaction } from "./recall";

type StoredDraft = ComposerDraft | null;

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
   * name.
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
} & (
  | {
      onSubmit: (
        message: ComposerMessage<Data | undefined, Result>
      ) => void | Promise<void>;
      delivery?: never;
    }
  | {
      onSubmit?: never;
      delivery: {
        submit: (
          request: ComposerRequest<Data | undefined, Intent | "send", Result>
        ) => ComposerReceipt | Promise<ComposerReceipt>;
      };
    }
);

const Suggestions = ({ children }: { children: ReactNode }) => (
  <EditorSuggestionMenuRoot {...useComposerSuggestions()}>
    {children}
  </EditorSuggestionMenuRoot>
);

const Submit = ({
  disabled,
  onClick,
  ...props
}: ComponentProps<typeof Button>) => {
  const { submit } = useComposerActions();
  const { validateEmpty } = useControls();
  const reason = useComposerAvailability();
  const ready = reason === "ready" || (validateEmpty && reason === "empty");

  return (
    <Button
      {...props}
      disabled={disabled === true || !ready}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          submit();
        }
      }}
    />
  );
};

const noPlugins: readonly ComposerPlugin[] = [];

const noReferences: readonly EditorReference[] = [];

const noDrafts: readonly ComposerDraft[] = [];

const isEmptyDraft = (doc: Node) =>
  doc.textContent.trim() === "" && readEditorReferences(doc).length === 0;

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
    history = noDrafts,
    submitOn,
    taskItem,
    referenceView,
  } = props;

  const { preset, sources } = useMemo(
    () => composeComposerPlugins(plugins),
    [plugins]
  );

  const files = useDraftFiles(manager, props.attachments);

  const editorRef = useRef<Editor | null>(null);

  const delivery = useMemo(() => createComposerDelivery(), []);
  const [generation, setGeneration] = useState(0);
  const revision = useRef(0);
  const restoring = useRef(false);
  useEffect(() => delivery.dispose, [delivery]);

  const restore = useStableCallback((editor: Editor, draft: StoredDraft) => {
    if (!draft || revision.current !== 0 || editor.isDestroyed) {
      return;
    }

    let doc: Node;

    try {
      // A document from an older schema throws here rather than losing nodes.
      doc = editor.schema.nodeFromJSON(draft.document);
      doc.check();
    } catch {
      return;
    }

    restoring.current = true;
    editor.chain().setMeta("addToHistory", false).setContent(doc).run();
    restoring.current = false;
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
        manager?.clear();
        files?.intake.reset();
        files?.paste.reset();
        setGeneration((value) => value + 1);
        onDraftChange?.(null);
        onClear?.();
      }
    }
  );

  const submit = useStableCallback((editor: Editor) => {
    const reason = availability(
      contentState(editor, allowAttachmentsOnly, scopeKey, Boolean(manager)),
      blocked || readOnly,
      manager?.blockers()[0]?.status,
      delivery.getSnapshot()
    );

    if (reason === "empty") {
      props.onEmpty?.();
    }

    if (reason !== "ready") {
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

    const send = props.delivery
      ? props.delivery.submit
      : acceptSubmission(props.onSubmit);

    void delivery.submit(
      {
        operationId,
        snapshot: message,
        intent: intent ?? "send",
      },
      send,
      () => {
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
    history.map(({ document }) =>
      restoreEditorReferences(
        document,
        ({ scope, id }) =>
          scope !== scopeKey || manager?.uploads.get(id) !== undefined
      )
    )
  );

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
          createRecall({
            history: readHistory,
            isEmpty: ({ doc }) => isEmptyDraft(doc),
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
      readHistory,
    ]
  );

  const validateEmpty = Boolean(props.onEmpty);

  const controls = useMemo(
    () => ({
      delivery,
      validateEmpty,
      scopeKey,
      submit,
      snapshot,
      allowAttachmentsOnly,
      sources,
      context,
      blocked: blocked || readOnly,
    }),
    [
      delivery,
      validateEmpty,
      scopeKey,
      submit,
      snapshot,
      allowAttachmentsOnly,
      blocked,
      readOnly,
      sources,
      context,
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
            const document: unknown = own.toJSON();

            onDraftChange(
              isEmptyDraft(own)
                ? null
                : readComposerDraft({
                    version: COMPOSER_DRAFT_VERSION,
                    document,
                  })
            );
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

const ComposerRoot = <Data, Intent, Result>(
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
  Suggestions,
};

export { Composer };

export type { ComposerRootProps };
