import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
} from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  serializeMarkdown,
  useEditorInstance,
} from "@erbium/ui/editor/editor";
import { Schema } from "effect";
import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";

import { Prompt } from "@/chat/schema";

const ComposerValues = Schema.toStandardSchemaV1(
  Schema.Struct({ prompt: Prompt })
);

const extensions = createEditorExtensions();

interface ComposerProps {
  /** Called with the trimmed prompt. The box clears once it resolves. */
  onSubmit: (prompt: string) => void | Promise<void>;
  /** A reply is streaming: the send button becomes a stop button. */
  busy?: boolean;
  onStop?: () => void;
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
  onSubmit,
  busy = false,
  onStop,
  placeholder = "Ask the agent…",
  autoFocus = false,
}: ComposerProps & { onSent: () => void }) => {
  const editor = useEditorInstance();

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

      const submitted = editor?.state.doc;

      setFailed(false);

      try {
        await onSubmit(value.prompt.trim());
      } catch {
        setFailed(true);

        return;
      }

      if (editor && !editor.isDestroyed && editor.state.doc === submitted) {
        onSent();
      }
    },
    validators: { onDynamic: ComposerValues },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // An input method editor uses Enter to confirm its candidate, not to send.
    if (
      event.target === editor?.view.dom &&
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();

      if (!(busy || event.repeat || form.state.isSubmitting)) {
        event.currentTarget.closest("form")?.requestSubmit();
      }
    }
  };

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
        form.setFieldValue(
          "prompt",
          editor ? serializeMarkdown(editor.getJSON()) : ""
        );
      }}
    >
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <InputGroup>
              <EditorContent
                className="relative max-h-48 min-h-16 w-full overflow-y-auto px-3 py-2 [&_.tiptap]:min-h-12 [&_.tiptap:focus-visible]:ring-0"
                data-placeholder={placeholder}
                aria-invalid={!field.state.meta.isValid}
                onBlur={field.handleBlur}
                onKeyDownCapture={handleKeyDown}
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
