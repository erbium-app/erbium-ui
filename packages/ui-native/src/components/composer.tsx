import {
  Composer as Primitive,
  useSessionComposer,
} from "@erbium-ui/react-native/composer";
import type {
  ComposerRootProps as RootProps,
  SessionComposerOptions,
} from "@erbium-ui/react-native/composer";
import {
  sessionControl,
  sessionMessage,
} from "@erbium-ui/react-native/session";
import type { Prompt } from "@erbium-ui/react-native/session";

import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Button } from "./button";
import { Text } from "./text";
import { Textarea } from "./textarea";

interface ComposerRootProps extends Styled<RootProps>, SessionComposerOptions {
  value: string;
  onValueChange: (text: string) => void;
  onQueue?: (prompt: Prompt) => void;
}

const busyState = (state: SessionComposerOptions["view"]["state"]) =>
  ["working", "waitingForChildren", "waitingForPerson"].includes(state);

const questionLabel = (
  question: SessionComposerOptions["view"]["questions"][number] | undefined
) =>
  question?._tag === "Input" || question?._tag === "Approval" ? (
    <Text>{question.prompt}</Text>
  ) : null;

const Root = ({
  view,
  capabilities,
  onAction,
  onQueue,
  value,
  onValueChange,
  className,
  ...props
}: ComposerRootProps) => {
  const options = { view, capabilities, onAction };
  const { submit, stop } = useSessionComposer(options);
  const prompt = { text: value };
  const steer = sessionControl(options, { _tag: "Steer", prompt });
  const send = sessionMessage(options, prompt);

  const busy = busyState(view.state);

  const [question] = view.questions;

  const answer =
    question?._tag === "Input"
      ? sessionControl(options, {
          _tag: "Reply",
          questionId: question.id,
          text: value,
        })
      : null;

  const queue = busy && !steer && !question ? onQueue : undefined;
  const fallback = queue ? "Queue" : "Send";
  const sendLabel = steer ? "Steer" : fallback;
  const label = answer ? "Answer" : sendLabel;
  const available = send ?? steer ?? queue ?? answer;

  return (
    <Primitive.Root {...props} className={cn("gap-related", className)}>
      {questionLabel(question)}
      {question?._tag === "Approval"
        ? [true, false].map((approved) => {
            const action = sessionControl(options, {
              _tag: "Decision",
              questionId: question.id,
              approved,
            });

            return action ? (
              <Button
                key={String(approved)}
                onPress={() => {
                  onAction(action);
                }}
              >
                {approved ? "Allow once" : "Reject"}
              </Button>
            ) : null;
          })
        : null}
      {question?._tag === "Input" && answer
        ? question.choices.map((text) => (
            <Button
              key={text}
              onPress={() => {
                onValueChange(text);
              }}
            >
              {text}
            </Button>
          ))
        : null}
      <Textarea
        aria-label="Message"
        value={value}
        onValueChange={onValueChange}
        maxLength={32_768}
      />
      <Button
        disabled={!value.trim() || !available}
        onPress={() => {
          if (answer) {
            onAction(answer);
          } else if (queue) {
            queue(prompt);
          } else {
            submit(prompt);
          }
        }}
      >
        {label}
      </Button>
      {stop ? <Button onPress={stop}>Stop</Button> : null}
    </Primitive.Root>
  );
};

const Composer = { Root };

export { Composer };

export type { ComposerRootProps };
