import {
  Composer as Primitive,
  useComposerAction,
} from "@erbium-ui/react/composer";
import type {
  ComposerActionBlocker,
  ComposerActionName,
} from "@erbium-ui/react/composer";

import { Icon } from "#components/icon";
import { InputGroupButton } from "#components/input-group";
import { Kbd } from "#components/kbd";
import { StatefulIcon } from "#components/stateful-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/tooltip";
import { cn } from "#lib/utils";

const submitLabels: Record<ComposerActionName, string> = {
  send: "Send",
  queue: "Queue",
  answer: "Answer",
  stop: "Stop",
  resume: "Resume queue",
};

type ComposerSubmitLabels = typeof submitLabels;

// An empty draft explains itself.
const submitReasons: Record<Exclude<ComposerActionBlocker, "empty">, string> = {
  blocked: "Sending is off",
  loading: "Loading the chat",
  "missing-attachment": "Remove the missing file first",
  readonly: "Sending is off",
  replying: "Wait for the reply",
  submitting: "Sending",
  uncertain: "Check the conversation first",
  "upload-failed": "Retry or remove the failed file",
  uploading: "Waiting for the upload",
};

type ComposerSubmitReasons = typeof submitReasons;

// Keyed by what they show: an answer is sent, so the icon holds still between the two.
const icons = {
  send: <Icon name="send" />,
  queue: <Icon name="queue-02" />,
  stop: <Icon name="stop" />,
  resume: <Icon name="play" />,
};

interface ComposerSubmitProps {
  /** The name of each action, for the button and its tooltip. */
  labels?: Partial<ComposerSubmitLabels>;
  /** Why the action has to wait, shown in the tooltip. */
  reasons?: Partial<ComposerSubmitReasons>;
  className?: string;
}

/**
 * The composer's one button. It sends, queues, answers, stops or resumes, as the root's session
 * and the draft need, and says in its tooltip which, or what it waits for.
 */
const ComposerSubmit = ({
  labels,
  reasons,
  className,
}: ComposerSubmitProps) => {
  const { action, reason } = useComposerAction();
  const label = { ...submitLabels, ...labels }[action];

  const waitsFor =
    reason === null || reason === "empty"
      ? null
      : { ...submitReasons, ...reasons }[reason];

  return (
    <Tooltip>
      <Primitive.Submit
        aria-label={label}
        aria-description={waitsFor ?? undefined}
        // Within reach, so the tooltip can say what it waits for.
        focusableWhenDisabled={waitsFor !== null}
        render={
          <TooltipTrigger
            render={
              <InputGroupButton
                size="icon-sm"
                variant="default"
                className={cn(
                  "relative z-1 ms-auto peer-data-[slot=composer-stop]/composer-stop:ms-0",
                  waitsFor !== null && "data-disabled:pointer-events-auto",
                  className
                )}
              />
            }
          />
        }
      >
        <StatefulIcon
          state={action === "answer" ? "send" : action}
          icons={icons}
        />
      </Primitive.Submit>
      <TooltipContent>
        {waitsFor ?? label}
        {action === "stop" && <Kbd hotkey="Escape" />}
      </TooltipContent>
    </Tooltip>
  );
};

/**
 * Stops the reply while the submit button queues what is written, so Stop is never out of reach.
 * It slides out from under that button as the icon there changes, and back under it afterwards,
 * where it takes no room. Render it just before the submit button.
 */
const ComposerStop = ({
  label = submitLabels.stop,
  className,
}: {
  label?: string;
  className?: string;
}) => (
  <Tooltip>
    <Primitive.Stop
      keepMounted
      aria-label={label}
      render={
        <TooltipTrigger
          render={
            <InputGroupButton
              size="icon-sm"
              data-slot="composer-stop"
              className={cn(
                "peer/composer-stop ms-auto transition-slide-out duration-ui ease-ui-out motion-reduce:transition-none",
                "data-hidden:-me-[calc(var(--control-height-small)+var(--space-related))] data-hidden:scale-50 data-hidden:opacity-0",
                className
              )}
            />
          }
        />
      }
    >
      <Icon name="stop" />
    </Primitive.Stop>
    <TooltipContent>
      {label}
      <Kbd hotkey="Escape" />
    </TooltipContent>
  </Tooltip>
);

export { ComposerStop, ComposerSubmit };

export type {
  ComposerSubmitLabels,
  ComposerSubmitProps,
  ComposerSubmitReasons,
};
