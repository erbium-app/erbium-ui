import { useTimeout } from "@base-ui/utils/useTimeout";
import { useEffect, useEffectEvent, useId, useRef } from "react";
import type { MouseEvent, ReactNode } from "react";

import { useControllableState } from "#lib/use-controllable-state";
import { cn } from "#lib/utils";

import { Button } from "./button";
import { Icon } from "./icon";
import { Spinner } from "./spinner";

type StatefulButtonState = "idle" | "loading" | "success" | "error";

type StatefulButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "loading" | "nativeButton" | "onClick" | "onError" | "render"
> & {
  children: ReactNode;
  /** Shown and announced when the action fails. @default "Failed", for screen readers only */
  errorLabel?: ReactNode;
  /** How long the error state stays before returning to idle, in milliseconds. @default 3000 */
  errorDuration?: number;
  /** An async click handler drives the state when `state` is uncontrolled. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void | Promise<void>;
  /**
   * Receives the rejection of an async `onClick`. Without it, the error goes to `reportError`, so
   * global error handlers still see it.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the rejection reason of the caller's own onClick promise is passed back to the caller unchanged; the button never reads it.
  onError?: (error: unknown) => void;
  onStateChange?: (state: StatefulButtonState) => void;
  state?: StatefulButtonState;
  /** How long the success state stays before returning to idle, in milliseconds. @default 1500 */
  successDuration?: number;
  /** Shown and announced when the action succeeds. @default "Success", for screen readers only */
  successLabel?: ReactNode;
};

const layer =
  "pointer-events-none translate-y-1 opacity-0 transition-[opacity,translate] duration-150 motion-reduce:transition-none";

/**
 * A button that shows loading, success and error feedback for an async action. The spinner,
 * check and error icon replace the label in place, so the button keeps its width. One polite
 * live region announces each change, and the button's accessible name stays the idle label.
 */
const StatefulButton = ({
  children,
  className,
  disabled,
  errorDuration = 3000,
  errorLabel,
  focusableWhenDisabled,
  onClick,
  onError,
  onStateChange,
  state: stateProp,
  successDuration = 1500,
  successLabel,
  ...props
}: StatefulButtonProps) => {
  const [state, changeState] = useControllableState<StatefulButtonState>(
    stateProp,
    "idle",
    onStateChange
  );

  const labelId = useId();
  const inFlight = useRef(false);
  const timer = useTimeout();

  const reset = useEffectEvent(() => {
    changeState("idle");
  });

  useEffect(() => {
    if (state === "success") {
      timer.start(successDuration, reset);
    } else if (state === "error") {
      timer.start(errorDuration, reset);
    }

    return timer.clear;
  }, [state, successDuration, errorDuration, timer]);

  // Awaits the click handler's promise. The success branch stays outside `try`, as with
  // `then(onFulfilled, onRejected)`, so an error thrown while entering success is not reported
  // through onError; an error thrown by onError itself still rejects the returned promise.
  const settle = async (pending: PromiseLike<void>) => {
    try {
      await pending;
    } catch (error) {
      inFlight.current = false;
      changeState("error");

      if (onError) {
        onError(error);
      } else {
        reportError(error);
      }

      return;
    }

    inFlight.current = false;
    changeState("success");
  };

  // An error stays clickable so the action can be retried at once.
  const busy = state === "loading" || state === "success";

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (busy || inFlight.current) {
      event.preventDefault();

      return;
    }

    if (!onClick) {
      return;
    }

    const result = onClick(event);

    if (
      stateProp !== undefined ||
      !result ||
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a thenable is identified by its callable `then` (the Promises/A+ contract), which also accepts promises from other realms that `instanceof Promise` would miss.
      typeof result.then !== "function"
    ) {
      return;
    }

    inFlight.current = true;
    changeState("loading");
    void settle(result);
  };

  const status = {
    error: errorLabel ?? "Failed",
    idle: null,
    loading: "Loading",
    success: successLabel ?? "Success",
  }[state];

  return (
    <Button
      aria-labelledby={props["aria-label"] === undefined ? labelId : undefined}
      {...props}
      data-state={state}
      aria-busy={state === "loading"}
      disabled={disabled === true || busy}
      focusableWhenDisabled={busy || focusableWhenDisabled}
      onClick={handleClick}
      className={cn(
        "group/stateful-button data-[state=loading]:data-disabled:opacity-100 data-[state=success]:data-disabled:opacity-100",
        className
      )}
    >
      <span className="grid items-center justify-items-center gap-[inherit] *:col-start-1 *:row-start-1 *:flex *:items-center *:justify-center *:gap-[inherit]">
        {/* Names the button in every state, so it is never hidden from assistive technology. */}
        <span
          id={labelId}
          className="pointer-events-none -translate-y-1 opacity-0 transition-[opacity,translate] duration-150 group-data-[state=idle]/stateful-button:translate-y-0 group-data-[state=idle]/stateful-button:opacity-100 motion-reduce:transition-none"
        >
          {children}
        </span>
        <span
          aria-hidden
          className={cn(
            layer,
            "group-data-[state=loading]/stateful-button:translate-y-0 group-data-[state=loading]/stateful-button:opacity-100"
          )}
        >
          <Spinner />
        </span>
        <span
          aria-hidden
          className={cn(
            layer,
            "group-data-[state=success]/stateful-button:translate-y-0 group-data-[state=success]/stateful-button:opacity-100"
          )}
        >
          <Icon name="check" />
          {successLabel}
        </span>
        <span
          aria-hidden
          className={cn(
            layer,
            "group-data-[state=error]/stateful-button:translate-y-0 group-data-[state=error]/stateful-button:opacity-100"
          )}
        >
          <Icon name="alert-01" className="text-error" />
          {errorLabel}
        </span>
      </span>
      <output className="sr-only">{status}</output>
    </Button>
  );
};

export { StatefulButton };

export type { StatefulButtonProps, StatefulButtonState };
