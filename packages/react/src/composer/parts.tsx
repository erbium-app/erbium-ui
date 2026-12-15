import type { Content, Editor } from "@tiptap/core";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import { useEditorInstance } from "#editor/context";
import { isEditorEditable } from "#editor/core";
import { ManagedEditorRoot, EditorRootContent } from "#editor/parts";
import type { EditorRootProps } from "#editor/parts";
import { createComposerExtensions } from "#editor/presets/composer";
import type { ComposerPresetOptions } from "#editor/presets/composer";
import {
  readEditorReferences,
  readEditorAttachments,
} from "#editor/reference/core";
import { missingContext } from "#internal/dom";
import { useStableCallback } from "#internal/use-stable-callback";
import { createUploadId } from "#upload/core";

import { canSubmit, createComposerDelivery } from "./core";
import type { ComposerRequest, ComposerReceipt } from "./core";

interface ComposerRootProps<Data = undefined, Intent = "send"> {
  children: ReactNode;
  scopeKey: string;
  label: string;
  defaultValue?: Content;
  data?: Data;
  intent?: Intent;
  preset?: Omit<ComposerPresetOptions, "onSubmit">;
  readOnly?: boolean;
  blocked?: boolean;
  allowAttachmentsOnly?: boolean;
  onDocumentChange?: EditorRootProps["onDocumentChange"];
  onSubmit: (
    request: ComposerRequest<Data | undefined, Intent | "send">
  ) => ComposerReceipt | Promise<ComposerReceipt>;
  onClear?: () => void;
}

interface Controls {
  delivery: ReturnType<typeof createComposerDelivery>;
  submit: (editor: Editor) => void;
  blocked: boolean;
  scopeKey: string;
  allowAttachmentsOnly: boolean;
}

const Context = createContext<Controls | null>(null);

const useControls = () =>
  use(Context) ?? missingContext("Composer parts", "<Composer.Root>");

const hasContent = (editor: Editor, allowFiles: boolean) => {
  const { doc } = editor.state;

  if (doc.textContent.trim() || readEditorReferences(doc).length > 0) {
    return true;
  }

  return allowFiles && readEditorAttachments(doc).length > 0;
};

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
  const { submit, delivery } = useControls();

  return {
    submit: () => {
      if (editor) {
        submit(editor);
      }
    },
    reconcile: delivery.reconcile,
    focus: () => editor?.commands.focus(),
  };
};

const useComposerCanSubmit = () => {
  const editor = useEditorInstance();
  const { blocked, allowAttachmentsOnly } = useControls();
  const status = useComposerSubmission();

  const ready = useSyncExternalStore(
    (listener) => {
      editor?.on("update", listener);

      return () => {
        editor?.off("update", listener);
      };
    },
    () => isEditorEditable(editor) && hasContent(editor, allowAttachmentsOnly),
    () => false
  );

  return ready && !blocked && canSubmit(status);
};

const Draft = <Data, Intent>({
  scopeKey,
  children,
  preset,
  label,
  defaultValue,
  readOnly = false,
  blocked = false,
  allowAttachmentsOnly = false,
  onDocumentChange,
  onSubmit,
  onClear,
  intent,
  data,
}: ComposerRootProps<Data, Intent>) => {
  const delivery = useMemo(() => createComposerDelivery(), []);
  const [generation, setGeneration] = useState(0);
  const revision = useRef(0);
  useEffect(() => delivery.dispose, [delivery]);

  const clear = useStableCallback(
    (editor: Editor, stamp: number, payload: Data | undefined) => {
      if (
        revision.current === stamp &&
        data === payload &&
        !editor.isDestroyed
      ) {
        setGeneration((value) => value + 1);
        onClear?.();
      }
    }
  );

  const submit = useStableCallback((editor: Editor) => {
    if (
      blocked ||
      !isEditorEditable(editor) ||
      !canSubmit(delivery.getSnapshot()) ||
      !hasContent(editor, allowAttachmentsOnly)
    ) {
      return;
    }

    const snapshot = {
      scopeKey,
      data,
      revision: revision.current,
      document: editor.getJSON(),
    };

    void delivery.submit(
      { snapshot, operationId: createUploadId(), intent: intent ?? "send" },
      onSubmit,
      () => {
        clear(editor, snapshot.revision, data);
      }
    );
  });

  const extensions = useMemo(
    () => createComposerExtensions({ ...preset, onSubmit: submit }),
    [preset, submit]
  );

  const controls = useMemo(
    () => ({
      delivery,
      scopeKey,
      submit,
      allowAttachmentsOnly,
      blocked: blocked || readOnly,
    }),
    [delivery, scopeKey, blocked, readOnly, submit, allowAttachmentsOnly]
  );

  return (
    <Context value={controls}>
      <ManagedEditorRoot
        resetKey={generation}
        extensions={extensions}
        label={label}
        defaultValue={generation === 0 ? defaultValue : undefined}
        readOnly={readOnly}
        onDocumentChange={(doc, details) => {
          revision.current += 1;
          onDocumentChange?.(doc, details);
        }}
      >
        {children}
      </ManagedEditorRoot>
    </Context>
  );
};

const ComposerRoot = <Data, Intent>(props: ComposerRootProps<Data, Intent>) => (
  <Draft key={props.scopeKey} {...props} />
);

const Composer = { Root: ComposerRoot, Input: EditorRootContent };

export {
  Composer,
  useComposerActions,
  useComposerCanSubmit,
  useComposerScopeKey,
  useComposerSubmission,
};

export type { ComposerRootProps };
