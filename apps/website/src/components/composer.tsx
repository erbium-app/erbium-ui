import {
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { Composer as PromptComposer } from "@erbium/ui/blocks/composer";
import { Button } from "@erbium/ui/components/button";
import { Form, useAppForm } from "@erbium/ui/components/form";
import {
  InputGroupButton,
  InputGroupText,
} from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { Textarea } from "@erbium/ui/components/textarea";
import { useEditorInstance } from "@erbium/ui/editor/editor";
import { Schema } from "effect";
import { useCallback, useEffect, useState } from "react";

import { Prompt } from "@/chat/schema";

import { useSelectionReceiver } from "./scratchpad";
import type { Quote } from "./scratchpad";

const messageText = (prompt: string, quote: Quote | null) => {
  if (!quote || !quote.text.trim()) {
    return prompt.trim();
  }

  const lines = quote.text
    .split(/\r\n?|\n/u)
    .map((line) => `> ${line}`)
    .join("\n");

  return `${prompt.trim()}\n\n> ${quote.source}\n>\n${lines}`;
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

const formatMessage = (
  { markdown, attachments: files }: ComposerMessage<unknown>,
  quote: Quote | null
) =>
  messageText(markdown, quote) +
  files
    .map((file) =>
      messageText("", {
        source: file.label,
        text: Schema.is(Schema.String)(file.result) ? file.result : "",
      })
    )
    .join("");

interface ComposerProps {
  /** Called with the trimmed prompt. The box clears once it resolves. */
  onSubmit: (prompt: string) => void | Promise<void>;
  /** A reply is streaming: the send button becomes a stop button. */
  busy?: boolean;
  onStop?: () => void;
  /** Only the active chat receives explicit scratchpad selections. */
  receiveSelection?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}

const PromptForm = ({
  form,
  quote,
  changeQuote,
  preview,
  setPreview,
  receiveSelection = false,
  autoFocus,
  children,
}: {
  form: React.ComponentProps<typeof Form>["form"];
  quote: Quote | null;
  changeQuote: (quote: Quote | null) => void;
  preview: string | null;
  setPreview: (value: string | null) => void;
  receiveSelection?: boolean;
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
  useSelectionReceiver(
    receiveSelection,
    useCallback(
      (next: Quote) => {
        changeQuote(next);
        editor?.commands.focus();
      },
      [changeQuote, editor]
    )
  );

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
      {quote && (
        <div className="grid gap-related pb-2">
          <div className="flex items-center justify-between">
            <span className="text-caption">Selection from {quote.source}</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                changeQuote(null);
              }}
            >
              Remove quote
            </Button>
          </div>
          <Textarea
            aria-label="Quoted text"
            value={quote.text}
            onChange={(event) => {
              changeQuote({ ...quote, text: event.target.value });
            }}
          />
        </div>
      )}
      {(quote !== null || files.length > 0) && (
        <div className="grid gap-related pb-2">
          <Button
            type="button"
            size="sm"
            disabled={blocked}
            variant="ghost"
            onClick={() => {
              const message = preview === null ? snapshot() : null;
              setPreview(message ? formatMessage(message, quote) : null);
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
  placeholder = "Ask the agent…",
  autoFocus = false,
  receiveSelection,
}: ComposerProps) => {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [focus, setFocus] = useState(autoFocus);

  const changeQuote = useCallback((value: Quote | null) => {
    setQuote(value);
    setPreview(null);
  }, []);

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
    <PromptComposer.Root
      scopeKey="prompt"
      label="Prompt"
      className={className}
      attachments={attachments}
      data={quote}
      blocked={busy}
      onEmpty={() => {
        void validate("");
      }}
      onDocumentChange={() => {
        setPreview(null);
      }}
      onClear={() => {
        changeQuote(null);
        form.reset();
        setFocus(true);
      }}
      delivery={{
        submit: async ({ operationId, snapshot }) => {
          if (!(await validate(snapshot.markdown))) {
            return { operationId, kind: "rejected", reason: "" };
          }

          try {
            await onSubmit(formatMessage(snapshot, snapshot.data ?? null));

            return { operationId, kind: "accepted" };
          } catch {
            return {
              operationId,
              kind: "rejected",
              reason:
                "Send unconfirmed. Check the conversation before retrying.",
            };
          }
        },
      }}
    >
      <PromptForm
        form={form}
        quote={quote}
        changeQuote={changeQuote}
        preview={preview}
        setPreview={setPreview}
        receiveSelection={receiveSelection}
        autoFocus={focus}
      >
        <form.AppField name="prompt">
          {(field) => (
            <field.Field>
              <PromptComposer.Frame>
                <PromptComposer.Beam />
                <PromptComposer.Status />
                <PromptComposer.Suggestions label="Attachments" />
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
                  <PromptComposer.Attach aria-label="Attach text or Markdown files" />
                  <InputGroupText className="hidden sm:flex">
                    <Kbd>Shift</Kbd>
                    <Kbd>Enter</Kbd>
                    for a new line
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
  );
};
