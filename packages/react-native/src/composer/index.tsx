import { sessionMessage, sessionControl } from "@erbium/core/session";
import type {
  SessionControls,
  ComposerAction,
  Prompt,
} from "@erbium/core/session";

import { Part } from "#internal/part";
import type { ViewPartProps } from "#internal/part";

type ComposerRootProps = ViewPartProps;

interface SessionComposerOptions extends SessionControls {
  onAction: (action: ComposerAction) => void;
}

const useSessionComposer = (options: SessionComposerOptions) => {
  const { view, onAction } = options;
  const stop = sessionControl(options, { _tag: "Interrupt" });

  const submit = (prompt: Prompt) => {
    const action =
      view.state === "working"
        ? sessionControl(options, { _tag: "Steer", prompt })
        : sessionMessage(options, prompt);

    if (action) {
      onAction(action);
    }
  };

  return {
    submit,
    stop: stop
      ? () => {
          onAction(stop);
        }
      : undefined,
  };
};

const Root = (props: ComposerRootProps) => (
  <Part as="view" props={props} state={{}} />
);

const Composer = { Root };

export { Composer, useSessionComposer };

export type { ComposerRootProps, SessionComposerOptions };
