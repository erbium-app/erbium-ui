import {
  composerContentParts,
  createComposerDraft,
  fileContentSource,
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
  useComposerTypingFocus,
} from "@erbium-ui/react/composer";
import type {
  ComposerUpload,
  ComposerContentPart,
  ComposerDraft,
  ComposerMessage,
  ComposerPlugin,
  ComposerIntent,
  ComposerStash,
} from "@erbium-ui/react/composer";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { Composer as PromptComposer } from "@erbium/ui/blocks/composer";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import { Button } from "@erbium/ui/components/button";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroupButton,
  InputGroupText,
} from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { Textarea } from "@erbium/ui/components/textarea";
import { useEditorInstance } from "@erbium/ui/editor/editor";
import { Option, Schema } from "effect";
import { createContext, use, useEffect, useMemo, useState } from "react";

import { Prompt } from "@/chat/schema";
import type { PromptQueue } from "@/components/chat-queue";
import { callApi } from "@/http/client";

// Commands and the suggested prompt match what the agent's tools can do.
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

const decodeSource = Schema.decodeUnknownOption(
  Schema.Struct({
    mimeType: Schema.String,
    type: Schema.Literal("data"),
    value: Schema.String,
  })
);

/** The scope of a prompt's uploads, as its references name them. */
export const promptScope = "prompt";

// Each file travels inline with the prompt, as TanStack AI's content parts carry it.
const attachments = {
  accept: "image/*,.txt,.md,.markdown",
  maxSize: 4_000_000,
  upload: fileContentSource,
  target: "page" as const,
  largePaste: { minLength: 4000 },
};

/** A prompt as TanStack AI's `sendMessage` takes it, with the draft it came from to show it again. */
export interface PromptMessage {
  content: ComposerContentPart[];
  metadata: { draft: ComposerDraft };
}

/*
 * The text the agent reads: the prompt, then a line for each image of the chat it references,
 * which the agent looks up by id. Uploads go as their own parts.
 */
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
  content: composerContentParts({
    ...message,
    markdown: promptText(message),
  }),
  metadata: { draft: createComposerDraft(message.document) },
});

/**
 * Gives a prompt to the chat's running reply. Resolves `false` when the reply ended before its
 * next step. The run's messages carry text, so a prompt with files waits for its own turn.
 */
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

// The bytes travel in the message, so a queued prompt gets its files back from there.
const readUploads = ({ attachments: sent }: Snapshot): ComposerUpload[] =>
  sent.flatMap(({ id, label, result }) => {
    const source = Option.getOrNull(decodeSource(result));

    return source
      ? [
          {
            file: new File(
              [
                Uint8Array.from(
                  atob(source.value),
                  (byte) => byte.codePointAt(0) ?? 0
                ),
              ],
              label,
              { type: source.mimeType }
            ),
            id,
            result,
          },
        ]
      : [];
  });

/** What the preview shows: the text, then each file that goes with it. */
const describePrompt = (message: Snapshot) =>
  [
    promptText(message),
    ...message.attachments.flatMap(({ label, result }) =>
      result === null ? [] : [`Attached: ${label}`]
    ),
  ].join("\n\n");

interface ComposerProps {
  /** Called with the captured prompt. The box clears once it resolves. */
  onSubmit: (prompt: Snapshot, intent: ComposerIntent) => void | Promise<void>;
  /** A reply is streaming: the box offers Stop, and what is sent goes to the queue. */
  busy?: boolean;
  /** The follow-ups waiting for the reply. */
  queue?: PromptQueue;
  /** Gives a prompt to the running reply. `false` when it ended first. */
  onSteer?: (prompt: Snapshot, id: string) => Promise<boolean>;
  /** The drafts set aside in this chat. */
  stash?: ComposerStash;
  onStop?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** Sweep the box as it mounts, to greet a new chat. */
  entrance?: boolean;
  /** Nothing can be sent yet, though the draft stays editable. */
  blocked?: boolean;
  /** Lays out what the composer holds: the chat, with `ComposerPanel` where the box goes. */
  className?: string;
  /** The chat's images, which the draft may mention or attach. */
  context?: readonly EditorReference[];
  /** References that go with the draft while they show, such as the image open in the lightbox. */
  attached?: readonly EditorReference[];
  /** Draws the references in `context` and `attached`. */
  resolve?: ReferencePreviewResolver;
  /** The chat's prompts, oldest first, which Up recalls in an empty box. */
  history?: readonly ComposerDraft[];
  /** Gives back what was typed before, once the box mounts. */
  restoreDraft?: () => ComposerDraft | null;
  /** Called with the unsent draft as it changes, or `null` once it is sent or emptied. */
  onDraftChange?: (draft: ComposerDraft | null) => void;
  children: React.ReactNode;
}

const usePromptForm = () =>
  useAppForm({
    defaultValues: { prompt: "" },
    validators: { onDynamic: ComposerValues },
  });

type PanelValue = Pick<
  ComposerProps,
  "busy" | "entrance" | "onSteer" | "onStop" | "placeholder" | "queue" | "stash"
> & {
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

/*
 * Focuses the draft when asked, such as for a new chat or after a send. It belongs to the
 * composer, not the box, so moving the box, as into the lightbox, never takes focus.
 */
const FocusWhen = ({ focus }: { focus: "mount" | "sent" | null }) => {
  const editor = useEditorInstance();
  useComposerTypingFocus();

  useEffect(() => {
    // Opening a page must not raise a phone's keyboard; after a send it is already up.
    if (focus === "sent" || (focus === "mount" && !hasTouchKeyboard())) {
      editor?.commands.focus();
    }
  }, [focus, editor]);

  return null;
};

const usePanel = () => {
  const value = use(Panel);

  if (value === null) {
    throw new Error("ComposerPanel must be inside a Composer.");
  }

  return value;
};

/**
 * The prompt box. The draft, its attachments and its history live in `Composer`, so the box can
 * be rendered in one place and then another, such as under an image in the lightbox, and keep
 * them all. Render it in one place at a time.
 */
export const ComposerPanel = () => {
  const {
    form,
    busy = false,
    entrance,
    onSteer,
    onStop,
    placeholder,
    queue,
    stash,
  } = usePanel();

  const stop = () => {
    // Stopping is not a request for the next prompt.
    queue?.pause();
    onStop?.();
  };

  return (
    <PromptForm>
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            {queue && (
              <PromptComposer.Queue
                queue={queue}
                readUploads={readUploads}
                className="max-h-40 overflow-y-auto"
                stash={stash}
                onSteer={busy ? onSteer : undefined}
              />
            )}
            <PromptComposer.Frame
              onKeyDown={(event) => {
                // An open menu or a suggestion takes the first press, and a held key is no second.
                const fresh = !event.defaultPrevented && !event.repeat;

                if (busy && fresh && event.key === "Escape") {
                  event.preventDefault();
                  stop();
                }
              }}
            >
              {/* A reply shows in the transcript, so it never draws the eye back to the box. */}
              <PromptComposer.Beam entrance={entrance} />
              <PromptComposer.Status activity={busy ? "Thinking" : undefined} />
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
                <PromptComposer.Attach aria-label="Attach images, text or Markdown files">
                  <Icon name="plus" />
                  Attach
                </PromptComposer.Attach>
                {stash && <PromptComposer.Stash stash={stash} />}
                <InputGroupText className="hidden sm:flex">
                  <Kbd>Shift</Kbd>
                  <Kbd>Enter</Kbd>
                  for a new line
                </InputGroupText>
                <InputGroupText className="hidden md:flex">
                  <Kbd>Tab</Kbd>
                  accepts a suggestion
                </InputGroupText>
                {busy && (
                  <InputGroupButton
                    size="sm"
                    variant="secondary"
                    className="ms-auto"
                    onClick={stop}
                  >
                    Stop
                  </InputGroupButton>
                )}
                <PromptComposer.Submit
                  label={busy ? "Queue" : "Send"}
                  className={busy ? "ms-0" : undefined}
                />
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

/**
 * The prompt's state: its draft, attachments, history and sending. It wraps the surface the box
 * belongs to and renders it as one box with `className`; place `ComposerPanel` inside where the
 * box goes.
 */
export const Composer = ({
  className,
  busy = false,
  queue,
  stash,
  entrance = true,
  onSteer,
  onStop,
  onSubmit,
  placeholder = "Ask the agent, @ for attachments, / for commands",
  autoFocus = false,
  blocked = false,
  context,
  attached,
  resolve,
  history,
  restoreDraft,
  onDraftChange,
  children,
}: ComposerProps) => {
  const [preview, setPreview] = useState<string | null>(null);

  const [focus, setFocus] = useState<"mount" | "sent" | null>(
    autoFocus ? "mount" : null
  );

  const form = usePromptForm();

  const validate = async (prompt: string) => {
    form.setFieldValue("prompt", prompt);
    await form.handleSubmit();

    return form.state.isValid;
  };

  const panel = useMemo(
    () => ({
      busy,
      entrance,
      form,
      onSteer,
      onStop,
      placeholder,
      preview,
      queue,
      setPreview,
      stash,
    }),
    [busy, entrance, form, onSteer, onStop, placeholder, preview, queue, stash]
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
      blocked={blocked}
      onEmpty={() => {
        void validate("");
      }}
      onDocumentChange={() => {
        setPreview(null);
      }}
      onClear={() => {
        form.reset();
        setFocus("sent");
      }}
      delivery={{
        submit: async ({ intent, operationId, snapshot }) => {
          if (!(await validate(promptText(snapshot)))) {
            return { operationId, kind: "rejected", reason: "" };
          }

          try {
            await onSubmit(snapshot, intent);
          } catch {
            return {
              operationId,
              kind: "rejected",
              reason:
                "Send unconfirmed. Check the conversation before retrying.",
            };
          }

          return { operationId, kind: "accepted" };
        },
      }}
    >
      <FocusWhen focus={focus} />
      <Panel value={panel}>{children}</Panel>
    </PromptComposer.Root>
  );
};
