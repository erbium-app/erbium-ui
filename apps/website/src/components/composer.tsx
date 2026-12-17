import {
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
} from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerPlugin,
} from "@erbium-ui/react/composer";
import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { Composer as PromptComposer } from "@erbium/ui/blocks/composer";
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
import { useEffect, useState } from "react";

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

const formatMessage = ({
  markdown,
  attachments: files,
}: ComposerMessage<unknown>) =>
  [
    markdown.trim(),
    ...files.map((file) =>
      quoteFile(
        file.label,
        Schema.is(Schema.String)(file.result) ? file.result : ""
      )
    ),
  ]
    .filter(Boolean)
    .join("\n\n");

interface ComposerProps {
  /** Called with the trimmed prompt. The box clears once it resolves. */
  onSubmit: (prompt: string) => void | Promise<void>;
  /** A reply is streaming: the send button becomes a stop button. */
  busy?: boolean;
  onStop?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** Sweeps light round the rim once as the composer mounts. */
  beam?: boolean;
  /** Nothing can be sent yet, though the draft stays editable. */
  blocked?: boolean;
  /** Holds the draft still during a send that leaves the page, so no edit is lost. */
  lockWhileSending?: boolean;
  className?: string;
}

const PromptForm = ({
  form,
  preview,
  setPreview,
  autoFocus,
  children,
}: {
  form: React.ComponentProps<typeof Form>["form"];
  preview: string | null;
  setPreview: (value: string | null) => void;
  autoFocus?: boolean;
  children: React.ReactNode;
}) => {
  const editor = useEditorInstance();
  const { submit, snapshot } = useComposerActions();
  const { files } = useComposerAttachments();
  const availability = useComposerAvailability();
  const blocked = availability !== "ready" && availability !== "empty";
  useEffect(() => {
    if (autoFocus === true) {
      editor?.commands.focus();
    }
  }, [autoFocus, editor]);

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
      {files.length > 0 && (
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

export const Composer = ({
  className,
  busy = false,
  onStop,
  onSubmit,
  placeholder = "Ask the agent, @ for attachments, / for commands",
  autoFocus = false,
  beam = true,
  blocked = false,
  lockWhileSending = false,
}: ComposerProps) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [focus, setFocus] = useState(autoFocus);
  const [sending, setSending] = useState(false);
  const locked = lockWhileSending && sending;

  const form = useAppForm({
    defaultValues: { prompt: "" },
    validators: { onDynamic: ComposerValues },
  });

  const validate = async (prompt: string) => {
    form.setFieldValue("prompt", prompt);
    await form.handleSubmit();

    return form.state.isValid;
  };

  return (
    <div data-composer-dock>
      <PromptComposer.Root
        scopeKey="prompt"
        label="Prompt"
        className={className}
        attachments={attachments}
        allowAttachmentsOnly
        plugins={plugins}
        blocked={busy || blocked}
        readOnly={locked}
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

            setSending(true);

            try {
              await onSubmit(message);
            } catch {
              setSending(false);

              return {
                operationId,
                kind: "rejected",
                reason:
                  "Send unconfirmed. Check the conversation before retrying.",
              };
            }

            setSending(false);

            return { operationId, kind: "accepted" };
          },
        }}
      >
        <PromptForm
          form={form}
          preview={preview}
          setPreview={setPreview}
          // Off while locked, so focus returns if the send fails.
          autoFocus={focus && !locked}
        >
          <form.AppField name="prompt">
            {(field) => (
              <field.Field>
                <PromptComposer.Frame>
                  {beam && <BorderBeam />}
                  <PromptComposer.Status
                    activity={busy ? "Thinking" : undefined}
                  />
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
      </PromptComposer.Root>
    </div>
  );
};
