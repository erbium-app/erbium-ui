import { Button } from "@erbium/ui/components/button";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
} from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { Textarea } from "@erbium/ui/components/textarea";
import {
  createComposerExtensions,
  Editor,
  EditorContent,
  serializeMarkdown,
  useEditorInstance,
} from "@erbium/ui/editor/editor";
import { Schema } from "effect";
import { useCallback, useEffect, useRef, useState } from "react";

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

const extensions = createComposerExtensions({
  onSubmit(editor) {
    editor.view.dom.closest("form")?.requestSubmit();
  },
});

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

/**
 * The prompt box. Enter sends and Shift+Enter starts a new line; an empty prompt is rejected by
 * the form, which shakes the box. While a reply streams, the send button stops it instead.
 */
const PromptForm = ({
  onSent,
  receiveSelection = false,
  onSubmit,
  busy = false,
  onStop,
  placeholder = "Ask the agent…",
  autoFocus = false,
}: ComposerProps & { onSent: () => void }) => {
  const editor = useEditorInstance();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const version = useRef(0);

  // Snapshot before asynchronous validation can race edits to the prompt or quote.
  const pending = useRef<{
    doc: NonNullable<typeof editor>["state"]["doc"];
    quote: Quote | null;
    version: number;
  } | null>(null);

  const changeQuote = useCallback((next: Quote | null) => {
    version.current += 1;
    setQuote(next);
    setPreview(null);
  }, []);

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

  useEffect(() => {
    const invalidate = () => {
      setPreview(null);
    };

    if (preview !== null) {
      editor?.on("update", invalidate);
    }

    return () => {
      editor?.off("update", invalidate);
    };
  }, [editor, preview]);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (autoFocus) {
      editor?.commands.focus();
    }
  }, [autoFocus, editor]);

  const form = useAppForm({
    defaultValues: { prompt: "" },
    onSubmit: async ({ value }) => {
      if (busy) {
        return;
      }

      const submitted = pending.current;

      if (!submitted) {
        return;
      }

      setFailed(false);

      try {
        await onSubmit(messageText(value.prompt, submitted.quote));
      } catch {
        setFailed(true);

        return;
      }

      if (
        editor &&
        !editor.isDestroyed &&
        editor.state.doc === submitted.doc &&
        version.current === submitted.version
      ) {
        onSent();
      }
    },
    validators: { onDynamic: ComposerValues },
  });

  return (
    <Form
      form={form}
      onSubmitCapture={(event) => {
        if (busy || form.state.isSubmitting) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      aria-label="Message the agent"
      onSubmit={() => {
        pending.current = editor
          ? { quote, doc: editor.state.doc, version: version.current }
          : null;
        form.setFieldValue(
          "prompt",
          editor ? serializeMarkdown(editor.getJSON()) : ""
        );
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
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setPreview(
                preview === null && editor
                  ? messageText(serializeMarkdown(editor.getJSON()), quote)
                  : null
              );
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
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <InputGroup>
              <EditorContent
                className="relative max-h-48 min-h-16 w-full overflow-y-auto px-3 py-2 [&_.tiptap]:min-h-12 [&_.tiptap:focus-visible]:ring-0"
                data-placeholder={placeholder}
                aria-invalid={!field.state.meta.isValid}
                onBlur={field.handleBlur}
              />
              <InputGroupAddon align="block-end">
                <InputGroupText>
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
                  <InputGroupButton
                    type="submit"
                    size="icon-sm"
                    variant="default"
                    className="ms-auto"
                    aria-label="Send"
                  >
                    <Icon name="send" />
                  </InputGroupButton>
                )}
              </InputGroupAddon>
            </InputGroup>
            <field.FieldError />
            {failed && (
              <p role="alert" className="text-caption">
                Send unconfirmed. Check the conversation before retrying.
              </p>
            )}
          </field.Field>
        )}
      </form.AppField>
    </Form>
  );
};

// Remount after submission so Undo cannot bring back a sent prompt.
export const Composer = ({ className, ...props }: ComposerProps) => {
  const [generation, setGeneration] = useState(0);

  return (
    <Editor
      key={generation}
      label="Prompt"
      extensions={extensions}
      className={className}
    >
      <PromptForm
        {...props}
        autoFocus={props.autoFocus === true || generation > 0}
        onSent={() => {
          setGeneration((current) => current + 1);
        }}
      />
    </Editor>
  );
};
