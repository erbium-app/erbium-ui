/* oxlint-disable anti-slop/no-runtime-typeof, eslint/prefer-named-capture-group -- upload results and data URIs are parsed at this attachment boundary. */
import {
  composerPrompt,
  createComposerDraft,
  fileDataUri,
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
  useComposerTypingFocus,
} from "@erbium-ui/react/composer";
import type {
  ComposerDraft,
  ComposerMessage,
  ComposerPlugin,
  ComposerSession,
  ComposerStash,
  ComposerUpload,
} from "@erbium-ui/react/composer";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { Composer as PromptComposer } from "@erbium/ui/blocks/composer";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import { Button } from "@erbium/ui/components/button";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Textarea } from "@erbium/ui/components/textarea";
import { useEditorInstance } from "@erbium/ui/editor/editor";
import { Schema } from "effect";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Prompt } from "@/chat/schema";
import { ModelSelector } from "@/components/model-selector";
import { callApi } from "@/http/client";

const plugins: ComposerPlugin[] = [
  {
    id: "commands",
    label: "Commands",
    commands: {
      items: [
        { id: "list", label: "List files", text: "List the workspace files " },
        { id: "read", label: "Read a file", text: "Read the file " },
        { id: "explain", label: "Explain", text: "Explain how " },
        {
          id: "generate",
          label: "Generate images",
          text: "Generate an image of ",
        },
      ],
    },
  },
  {
    id: "suggestion",
    label: "Suggestion",
    completion: {
      complete: ({ state }) =>
        state.doc.childCount === 1 && state.doc.firstChild?.content.size === 0
          ? "What files are in the workspace?"
          : null,
    },
  },
];

const ComposerValues = Schema.toStandardSchemaV1(
  Schema.Struct({ prompt: Prompt })
);

export const promptScope = "prompt";

const attachments = {
  accept: "image/*,.txt,.md,.markdown",
  maxSize: 4_000_000,
  upload: fileDataUri,
  target: "page" as const,
  largePaste: { minLength: 4000 },
};

export interface PromptMessage {
  files?:
    | readonly { description?: string; name?: string; uri: string }[]
    | undefined;
  metadata: { draft: ComposerDraft };
  text: string;
}

type Snapshot = ComposerMessage<unknown>;

const promptText = ({ markdown, attachments: sent }: Snapshot) =>
  [
    markdown.trim(),
    ...sent.flatMap(({ kind, id, label, result }) =>
      result === null ? [`Referencing ${kind} ${id}: ${label}`] : []
    ),
  ]
    .filter(Boolean)
    .join("\n\n");

export const toPrompt = (message: Snapshot): PromptMessage => ({
  ...composerPrompt(
    { ...message, markdown: promptText(message) },
    (attachment) =>
      typeof attachment.result === "string"
        ? { description: attachment.id, uri: attachment.result }
        : null
  ),
  metadata: { draft: createComposerDraft(message.document) },
});

export const steerPrompt = async (
  threadId: string,
  message: Snapshot,
  id: string
) =>
  message.attachments.some(({ result }) => result !== null)
    ? false
    : await callApi((client) =>
        client.agent.steer({
          payload: {
            id,
            threadId,
            metadata: toPrompt(message).metadata,
            text: promptText(message),
          },
        })
      );

const dataUri = /^data:(?<mime>[^;]+);base64,(?<value>.*)$/u;

const readUploads = ({ attachments: sent }: Snapshot): ComposerUpload[] =>
  sent.flatMap(({ id, label, result }) => {
    if (typeof result !== "string") {
      return [];
    }

    const match = dataUri.exec(result);

    if (match === null) {
      return [];
    }

    const mimeType = match.groups?.mime ?? "application/octet-stream";
    const value = match.groups?.value ?? "";

    return [
      {
        file: new File(
          [Uint8Array.from(atob(value), (byte) => byte.codePointAt(0) ?? 0)],
          label,
          { type: mimeType }
        ),
        id,
        result,
      },
    ];
  });

const describePrompt = (message: Snapshot) =>
  [
    promptText(message),
    ...message.attachments.flatMap(({ label, result }) =>
      result === null ? [] : [`Attached: ${label}`]
    ),
  ].join("\n\n");

interface ComposerProps {
  session: ComposerSession<Snapshot>;
  stash?: ComposerStash;
  placeholder?: string;
  autoFocus?: boolean;
  entrance?: boolean;
  className?: string;
  context?: readonly EditorReference[];
  attached?: readonly EditorReference[];
  resolve?: ReferencePreviewResolver;
  history?: readonly ComposerDraft[];
  restoreDraft?: () => ComposerDraft | null;
  onDraftChange?: (draft: ComposerDraft | null) => void;
  children: React.ReactNode;
}

const usePromptForm = () =>
  useAppForm({
    defaultValues: { prompt: "" },
    validators: { onDynamic: ComposerValues },
  });

type PanelValue = Pick<ComposerProps, "entrance" | "placeholder" | "stash"> & {
  form: ReturnType<typeof usePromptForm>;
  preview: string | null;
  setPreview: (value: string | null) => void;
};

const Panel = createContext<PanelValue | null>(null);

const PromptForm = ({ children }: { children: React.ReactNode }) => {
  const { form, preview, setPreview } = usePanel();
  const { submit, snapshot } = useComposerActions();
  const { attachments: sending } = useComposerAttachments();
  const availability = useComposerAvailability();
  const blocked = availability !== "ready" && availability !== "empty";

  return (
    <Form
      form={form}
      aria-label="Message the agent"
      onSubmitCapture={(event) => {
        event.preventDefault();
        event.stopPropagation();
        submit();
      }}
    >
      {sending.length > 0 && (
        <div className="grid gap-related pb-2">
          <Button
            type="button"
            size="sm"
            disabled={blocked}
            variant="ghost"
            onClick={() => {
              const message = preview === null ? snapshot() : null;
              setPreview(message ? describePrompt(message) : null);
            }}
          >
            {preview === null ? "Preview message" : "Hide preview"}
          </Button>
          {preview !== null && (
            <Textarea
              readOnly
              aria-label="Message preview"
              value={preview}
              className="max-h-40 overflow-auto"
            />
          )}
        </div>
      )}

      {children}
    </Form>
  );
};

const hasTouchKeyboard = () =>
  "matchMedia" in globalThis && matchMedia("(pointer: coarse)").matches;

const FocusOnMount = ({ enabled }: { enabled: boolean }) => {
  const editor = useEditorInstance();
  const settled = useRef(!enabled);
  useComposerTypingFocus();

  useEffect(() => {
    if (editor && !settled.current && !hasTouchKeyboard()) {
      settled.current = true;
      editor.commands.focus();
    }
  }, [editor]);

  return null;
};

const usePanel = () => {
  const value = use(Panel);

  if (value === null) {
    throw new Error("ComposerPanel must be inside a Composer.");
  }

  return value;
};

export const ComposerPanel = () => {
  const { form, entrance, placeholder, stash } = usePanel();

  return (
    <PromptForm>
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <PromptComposer.Queue
              readUploads={readUploads}
              className="max-h-40 overflow-y-auto"
              stash={stash}
            />
            {stash && <PromptComposer.Stash stash={stash} />}
            <PromptComposer.Frame>
              <PromptComposer.Beam entrance={entrance} />
              <PromptComposer.Status />
              <PromptComposer.DropOverlay className="rounded-lg">
                Drop images, text or Markdown files
              </PromptComposer.DropOverlay>
              <PromptComposer.Input
                placeholder={placeholder}
                suggestionsLabel="Commands and attachments"
                aria-invalid={!field.state.meta.isValid}
                onBlur={field.handleBlur}
              />
              <PromptComposer.Toolbar>
                <PromptComposer.Tools
                  labels={{ files: "Images, text and Markdown" }}
                />
                <ModelSelector className="-ms-2" />
                <PromptComposer.Stop />
                <PromptComposer.Submit />
              </PromptComposer.Toolbar>
            </PromptComposer.Frame>
            <PromptComposer.FileErrors />
            <PromptComposer.PastedText />
            <field.FieldError />
            <PromptComposer.Error />
          </field.Field>
        )}
      </form.AppField>
    </PromptForm>
  );
};

export const Composer = ({
  className,
  session,
  stash,
  entrance = true,
  placeholder = "Ask the agent",
  autoFocus = false,
  context,
  attached,
  resolve,
  history,
  restoreDraft,
  onDraftChange,
  children,
}: ComposerProps) => {
  const [preview, setPreview] = useState<string | null>(null);

  const form = usePromptForm();

  const validate = async (prompt: string) => {
    form.setFieldValue("prompt", prompt);
    await form.handleSubmit();

    return form.state.isValid;
  };

  const panel = useMemo(
    () => ({ entrance, form, placeholder, preview, setPreview, stash }),
    [entrance, form, placeholder, preview, stash]
  );

  return (
    <PromptComposer.Root
      scopeKey={promptScope}
      label="Prompt"
      className={className}
      attachments={attachments}
      allowAttachmentsOnly
      plugins={plugins}
      context={context}
      attached={attached}
      resolve={resolve}
      history={history}
      restoreDraft={restoreDraft}
      onDraftChange={onDraftChange}
      session={session}
      onEmpty={() => {
        void validate("");
      }}
      onDocumentChange={() => {
        setPreview(null);
      }}
      onClear={() => {
        form.reset();
      }}
      delivery={{
        submit: async ({ intent, operationId, snapshot }) =>
          (await validate(promptText(snapshot)))
            ? await session.submit(snapshot, { intent, operationId })
            : { operationId, kind: "rejected", reason: "" },
      }}
    >
      <FocusOnMount enabled={autoFocus} />
      <Panel value={panel}>{children}</Panel>
    </PromptComposer.Root>
  );
};
