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
import type { ComponentProps, ReactNode } from "react";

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
  editorReferenceKey,
  readEditorAttachments,
  readEditorReferences,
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
import { captureMessage } from "./message";
import { composeComposerPlugins } from "./plugins";
import type { ComposerPlugin } from "./plugins";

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
   * lightbox. They come first in the attachments and go with a send, but never enter the
   * document, its Undo history or a stored draft, and alone they do not make a draft sendable.
   * Removing one hides it until the list changes.
   */
  attached?: readonly EditorReference[];
  attachments?: ComposerFiles<Result>;
  submitOn?: ComposerPresetOptions["submitOn"];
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
   * rejected or uncertain send keeps it. Restoring does not report back.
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

const noKeys: ReadonlySet<string> = new Set();

/*
 * The host's attached references, less the ones the reader removed. A removal lasts until the
 * host passes a different list, such as when the lightbox pages to another image.
 */
const useAttached = (
  attached: readonly EditorReference[],
  context: readonly EditorReference[]
) => {
  const listed = attached.map(editorReferenceKey).join("\n");
  const [removed, setRemoved] = useState({ listed, keys: noKeys });

  if (removed.listed !== listed) {
    setRemoved({ listed, keys: noKeys });
  }

  const visible = useMemo(
    () =>
      removed.keys.size === 0
        ? attached
        : attached.filter(
            (reference) => !removed.keys.has(editorReferenceKey(reference))
          ),
    [attached, removed.keys]
  );

  const hosted = useMemo(
    () => new Set([...context, ...attached].map(editorReferenceKey)),
    [context, attached]
  );

  const dismiss = useStableCallback((reference: EditorReference) => {
    const key = editorReferenceKey(reference);

    setRemoved((current) =>
      current.listed === listed && !current.keys.has(key)
        ? { listed, keys: new Set([...current.keys, key]) }
        : current
    );
  });

  return { attached: visible, hosted, dismiss };
};

const isEmptyDraft = (doc: Node) =>
  doc.textContent.trim() === "" &&
  readEditorReferences(doc).length === 0 &&
  readEditorAttachments(doc).length === 0;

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
    attached: attachedProp = noReferences,
    submitOn,
    taskItem,
    referenceView,
  } = props;

  const { preset, sources } = useMemo(
    () => composeComposerPlugins(plugins),
    [plugins]
  );

  const files = useDraftFiles(manager, props.attachments);

  const { attached, hosted, dismiss } = useAttached(
    attachedProp,
    context ?? noReferences
  );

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
    // `setContent` keeps the current document attributes, which hold the attachments.
    editor
      .chain()
      .setMeta("addToHistory", false)
      .setContent(draft.document)
      .command(({ tr }) => {
        for (const [name, value] of Object.entries(doc.attrs)) {
          tr.setDocAttribute(name, value);
        }

        return true;
      })
      .run();
    restoring.current = false;
  });

  const snapshot = useStableCallback((editor: Editor) =>
    captureMessage(
      editor,
      scopeKey,
      revision.current,
      data,
      { manager, attached, hosted },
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
        setGeneration((value) => value + 1);
        onDraftChange?.(null);
        onClear?.();
      }
    }
  );

  const submit = useStableCallback((editor: Editor) => {
    const reason = availability(
      contentState(editor, allowAttachmentsOnly, manager?.scope, hosted),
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

  const uploads = Boolean(files);

  const extensions = useMemo(
    () =>
      createComposerExtensions({
        ...preset,
        submitOn,
        taskItem,
        onSubmit: submit,
        clipboard: uploads ? { onFiles: paste } : undefined,
        extensions: [
          ...createEditorReferenceExtensions(referenceView),
          ...(preset.extensions ?? []),
        ],
      }),
    [preset, submitOn, taskItem, submit, uploads, paste, referenceView]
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
      attached,
      hosted,
      dismiss,
      blocked: blocked || readOnly,
    }),
    [
      attached,
      hosted,
      dismiss,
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
          revision.current += 1;
          files?.intake.onDocumentChange(doc);

          if (onDraftChange && !restoring.current) {
            const document: unknown = doc.toJSON();

            onDraftChange(
              isEmptyDraft(doc)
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
