import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { Schema } from "effect";
import type { KeyboardEvent } from "react";

import { Prompt } from "@/chat/schema";

const ComposerValues = Schema.toStandardSchemaV1(
  Schema.Struct({ prompt: Prompt })
);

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
export const Composer = ({
  onSubmit,
  busy = false,
  onStop,
  placeholder = "Ask the agent…",
  autoFocus = false,
  className,
}: ComposerProps) => {
  const form = useAppForm({
    defaultValues: { prompt: "" },
    onSubmit: async ({ value, formApi }) => {
      await onSubmit(value.prompt.trim());
      formApi.reset();
    },
    validators: { onDynamic: ComposerValues },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // An input method editor uses Enter to confirm its candidate, not to send.
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();

      if (!busy) {
        void form.handleSubmit();
      }
    }
  };

  return (
    <Form form={form} aria-label="Message the agent" className={className}>
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <InputGroup>
              <InputGroupTextarea
                aria-label="Prompt"
                // oxlint-disable-next-line jsx-a11y/no-autofocus -- a new chat has one task: typing the prompt.
                autoFocus={autoFocus}
                className="max-h-48 min-h-16"
                name={field.name}
                placeholder={placeholder}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  field.handleChange(event.target.value);
                }}
                onKeyDown={handleKeyDown}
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
          </field.Field>
        )}
      </form.AppField>
    </Form>
  );
};
