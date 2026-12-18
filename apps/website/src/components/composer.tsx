import {
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
} from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerPlugin,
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
import { Schema } from "effect";
import { createContext, use, useEffect, useMemo, useState } from "react";

import { Prompt } from "@/chat/schema";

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

const quoteFile = (name: string, text: string) => {
  if (!text.trim()) {
    return "";
  }

  const lines = text
    .split(/\r\n?|\n/u)
    .map((line) => `> ${line}`)
    .join("\n");

  return `> ${name}\n>\n${lines}`;
};

const ComposerValues = Schema.toStandardSchemaV1(
  Schema.Struct({ prompt: Prompt })
);

// The chat endpoint takes Markdown. Read small text files locally and include their
// contents as quoted context only when the user sends the prompt.
const rules = { accept: ".txt,.md,.markdown", maxSize: 64_000 };

const readText = async (file: File) => {
  const text = await file.text();

  if (!text.trim() || text.includes(String.fromCodePoint(0))) {
    throw new Error("Choose a nonempty text file.");
  }

  return text;
};

const attachments = { ...rules, upload: readText, target: "page" as const };

// A text file is quoted with its contents. A reference to an image the agent made has no
// contents here, so it names the image for the agent to look up.
const formatAttachment = ({
  kind,
  id,
  label,
  result,
}: ComposerMessage<unknown>["attachments"][number]) =>
  Schema.is(Schema.String)(result)
    ? quoteFile(label, result)
    : `Referencing ${kind} ${id}: ${label}`;

const formatMessage = ({
  markdown,
  attachments: sent,
}: ComposerMessage<unknown>) =>
  [markdown.trim(), ...sent.map(formatAttachment)].filter(Boolean).join("\n\n");

interface ComposerProps {
  /** Called with the trimmed prompt. The box clears once it resolves. */
  onSubmit: (prompt: string) => void | Promise<void>;
  /** A reply is streaming: the send button becomes a stop button. */
  busy?: boolean;
  onStop?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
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
  children: React.ReactNode;
}

const usePromptForm = () =>
  useAppForm({
    defaultValues: { prompt: "" },
    validators: { onDynamic: ComposerValues },
  });

type PanelValue = Pick<ComposerProps, "busy" | "onStop" | "placeholder"> & {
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
              setPreview(message ? formatMessage(message) : null);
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

/*
 * Focuses the draft when asked, such as for a new chat or after a send. It belongs to the
 * composer, not the box, so moving the box, as into the lightbox, never takes focus.
 */
const FocusWhen = ({ focus }: { focus: boolean }) => {
  const editor = useEditorInstance();

  useEffect(() => {
    if (focus) {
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
  const { form, busy = false, onStop, placeholder } = usePanel();

  return (
    <PromptForm>
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <PromptComposer.Frame>
              <PromptComposer.Beam active={busy} />
              <PromptComposer.Status activity={busy ? "Thinking" : undefined} />
              <PromptComposer.Suggestions label="Commands and attachments" />
              <PromptComposer.Attachments label="Attached text files" />
              <PromptComposer.DropOverlay className="rounded-lg">
                Drop text or Markdown files
              </PromptComposer.DropOverlay>
              <PromptComposer.Input
                placeholder={placeholder}
                aria-invalid={!field.state.meta.isValid}
                onBlur={field.handleBlur}
              />
              <PromptComposer.Toolbar>
                <PromptComposer.Attach aria-label="Attach text or Markdown files">
                  <Icon name="plus" />
                  Attach
                </PromptComposer.Attach>
                <InputGroupText className="hidden sm:flex">
                  <Kbd>Shift</Kbd>
                  <Kbd>Enter</Kbd>
                  for a new line
                </InputGroupText>
                <InputGroupText className="hidden md:flex">
                  <Kbd>Tab</Kbd>
                  accepts a suggestion
                </InputGroupText>
                {busy ? (
                  <InputGroupButton
                    size="sm"
                    variant="secondary"
                    className="ms-auto"
                    onClick={onStop}
                  >
                    Stop
                  </InputGroupButton>
                ) : (
                  <PromptComposer.Submit />
                )}
              </PromptComposer.Toolbar>
            </PromptComposer.Frame>
            <PromptComposer.FileErrors />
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
  onStop,
  onSubmit,
  placeholder = "Ask the agent, @ for attachments, / for commands",
  autoFocus = false,
  blocked = false,
  context,
  attached,
  resolve,
  children,
}: ComposerProps) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [focus, setFocus] = useState(autoFocus);

  const form = usePromptForm();

  const validate = async (prompt: string) => {
    form.setFieldValue("prompt", prompt);
    await form.handleSubmit();

    return form.state.isValid;
  };

  const panel = useMemo(
    () => ({
      busy,
      form,
      onStop,
      placeholder,
      preview,
      setPreview,
    }),
    [busy, form, onStop, placeholder, preview]
  );

  return (
    <PromptComposer.Root
      scopeKey="prompt"
      label="Prompt"
      className={className}
      attachments={attachments}
      allowAttachmentsOnly
      plugins={plugins}
      context={context}
      attached={attached}
      resolve={resolve}
      blocked={busy || blocked}
      onEmpty={() => {
        void validate("");
      }}
      onDocumentChange={() => {
        setPreview(null);
      }}
      onClear={() => {
        form.reset();
        setFocus(true);
      }}
      delivery={{
        submit: async ({ operationId, snapshot }) => {
          const message = formatMessage(snapshot);

          if (!(await validate(message))) {
            return { operationId, kind: "rejected", reason: "" };
          }

          try {
            await onSubmit(message);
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
