import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { useFormatForAria, useHotkey } from "@tanstack/react-hotkeys";
import type { RegisterableHotkey } from "@tanstack/react-hotkeys";
import type { AnyRouter, RegisteredRouter } from "@tanstack/react-router";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { buttonVariants } from "#classes/button";
import { statefulIconStateClassNames } from "#classes/stateful-icon";
import { ButtonGroupSizeContext } from "#lib/button-group-size";
import { skeletonBlock } from "#lib/skeleton-hints";
import { useControllableState } from "#lib/use-controllable-state";
import { cn } from "#lib/utils";

import { Icon } from "./icon";
import { Kbd, KbdHint } from "./kbd";
import { hasLinkTarget, TargetLink } from "./link";
import type {
  AnyLinkTargetProps,
  HrefTargetProps,
  LinkTargetProps,
  NoTargetProps,
} from "./link";
import { Spinner } from "./spinner";

type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

/* Spinners follow the control's icon size rather than the control height. */
const spinnerSizes = {
  default: "sm",
  icon: "sm",
  "icon-lg": "default",
  "icon-sm": "xs",
  "icon-xs": "xs",
  lg: "default",
  sm: "xs",
  xs: "xs",
} as const satisfies Record<
  ButtonSize,
  NonNullable<React.ComponentProps<typeof Spinner>["size"]>
>;

const ButtonHotkeyContext = React.createContext<RegisterableHotkey | undefined>(
  undefined
);

interface ButtonOwnProps extends VariantProps<typeof buttonVariants> {
  /**
   * A shortcut that clicks the button while it is mounted, enabled and not busy. While the
   * user holds one of its modifiers, a badge shows it above the button,
   * unless a `ButtonShortcut` already labels it. Sets `aria-keyshortcuts` while the
   * shortcut can fire.
   */
  hotkey?: RegisterableHotkey;
  /** Where the hotkey badge portals, such as a fullscreen element. Defaults to the body. */
  hotkeyContainer?: React.ComponentProps<typeof KbdHint>["container"];
}

/** The phase of a button's action. */
type ButtonState = "idle" | "loading" | "success" | "error";

type ButtonClickEvent = Parameters<
  NonNullable<ButtonPrimitive.Props["onClick"]>
>[0];

interface ButtonFeedbackProps {
  /**
   * Runs the action. Return its promise and the button shows loading, then success or error, in
   * place of the label. Return nothing when something else, such as the router, shows the result.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-returns -- any handler is accepted; the button only checks whether the result is a thenable.
  onClick?: (event: ButtonClickEvent) => unknown;
  /**
   * The phase, for an action whose owner lives above the button, such as a form. The button
   * shows it as given and still reports a rejected click promise.
   */
  state?: ButtonState;
  /** Called with each phase change, and with `"idle"` when a result has been shown long enough. */
  onStateChange?: (state: ButtonState) => void;
  /**
   * Receives the reason a returned promise rejected. Without it, the reason goes to
   * `reportError`, so global error handlers still see it.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the rejection reason of the caller's own promise goes back to the caller unchanged; the button never reads it.
  onActionError?: (reason: unknown) => void;
  /** Shown beside the spinner and announced while loading. Announced as "Loading" by default. */
  loadingLabel?: string;
  /** Shown beside the check and announced on success. Announced as "Success" by default. */
  successLabel?: string;
  /** Shown beside the error icon and announced on failure. Announced as "Failed" by default. */
  errorLabel?: string;
  /** How long success shows before the button returns to idle, in milliseconds. @default 1500 */
  successDuration?: number;
  /** How long an error shows before the button returns to idle, in milliseconds. @default 3000 */
  errorDuration?: number;
}

type ButtonProps = Omit<ButtonPrimitive.Props, "onClick"> &
  NoTargetProps &
  ButtonOwnProps &
  ButtonFeedbackProps;

// A link styled as a button. Its children are plain content, so the hotkey badge can follow.
type ButtonLinkProps = (AnyLinkTargetProps | HrefTargetProps) &
  ButtonOwnProps & { children?: React.ReactNode };

/* Clicks the control on its hotkey while it is enabled, and names the registration for
   devtools and shortcut lists. */
const useButtonHotkey = (
  hotkey: RegisterableHotkey | undefined,
  enabled: boolean,
  name: string | undefined
) => {
  const ref = React.useRef<HTMLElement>(null);
  const formatForAria = useFormatForAria();

  // Clicking the element runs the consumer's onClick, a form submit, or the link.
  useHotkey(
    hotkey,
    () => {
      ref.current?.click();
    },
    { enabled, meta: name === undefined ? undefined : { name } }
  );

  // The formatter also announces keys that another control holds, so check this one is enabled.
  return { ariaKeyShortcuts: enabled ? formatForAria(hotkey) : undefined, ref };
};

const hotkeyClassName =
  "relative has-data-[slot=button-shortcut]:*:data-[slot=kbd-hint-anchor]:hidden";

/**
 * A link that looks like a button. It keeps the link role, which a Base UI `Button` would
 * replace with `role="button"`.
 */
const ButtonLink = ({
  className,
  hotkey,
  hotkeyContainer,
  variant = "default",
  size: itemSize,
  children,
  ...target
}: ButtonLinkProps) => {
  const inheritedSize = React.useContext(ButtonGroupSizeContext);
  const size = itemSize === undefined ? (inheritedSize ?? "default") : itemSize;

  return (
    <TargetLink
      data-slot="button"
      data-size={size}
      data-variant={variant}
      className={cn(
        buttonVariants({ size, variant }),
        hotkey !== undefined && hotkeyClassName,
        className
      )}
      {...target}
    >
      {children}
      {hotkey !== undefined && (
        <KbdHint hotkey={hotkey} container={hotkeyContainer} />
      )}
    </TargetLink>
  );
};

const HotkeyButtonLink = ({
  "aria-keyshortcuts": ariaKeyShortcuts,
  ref,
  ...props
}: ButtonLinkProps) => {
  const binding = useButtonHotkey(
    props.hotkey,
    !("disabled" in props && props.disabled === true),
    props["aria-label"] ?? props.title
  );

  return (
    <ButtonHotkeyContext.Provider value={props.hotkey}>
      <ButtonLink
        {...props}
        aria-keyshortcuts={ariaKeyShortcuts ?? binding.ariaKeyShortcuts}
        ref={useMergedRefs(ref, binding.ref)}
      />
    </ButtonHotkeyContext.Provider>
  );
};

// A thenable is identified by its callable `then`, the Promises/A+ contract, which also accepts
// promises from other realms that `instanceof Promise` would miss.
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- a click handler may return anything; only a thenable matters.
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  value !== null &&
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- see above: the `then` method is the contract.
  typeof value === "object" &&
  "then" in value &&
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- see above.
  typeof value.then === "function";

/* A text label slides out as the result slides in. An icon button swaps glyphs in place with
   StatefulIcon's morph, so its icon changes the way other stateful icons do. */
const feedbackLayerClassName = (
  phase: ButtonState,
  state: ButtonState,
  iconOnly: boolean
) => {
  const active = phase === state;

  // The label spans the button and keeps its distribution; results sit centered over it.
  const placement =
    phase === "idle"
      ? "[justify-content:inherit] justify-self-stretch"
      : "justify-center";

  if (iconOnly) {
    return cn(
      "pointer-events-none transition-[scale,opacity] duration-ui ease-ui-out motion-reduce:transition-none",
      placement,
      statefulIconStateClassNames[active ? "active" : "inactive"]
    );
  }

  return cn(
    "pointer-events-none transition-[opacity,translate] duration-150 motion-reduce:translate-y-0 motion-reduce:transition-none",
    placement,
    active && "translate-y-0 opacity-100",
    !active &&
      (phase === "idle"
        ? "-translate-y-1 opacity-0"
        : "translate-y-1 opacity-0")
  );
};

/* Runs the click and follows a returned promise. Uncontrolled, it owns the phase and locks the
   button while loading and briefly on success. Controlled, it shows the given phase and only
   reports a rejection. */
const useButtonFeedback = ({
  errorDuration = 3000,
  onActionError,
  onClick,
  onStateChange,
  state: stateProp,
  successDuration = 1500,
  ...props
}: ButtonProps) => {
  const { disabled, focusableWhenDisabled } = props;
  const controlled = stateProp !== undefined;

  const [state, changeState] = useControllableState<ButtonState>(
    stateProp,
    "idle",
    onStateChange
  );

  const running = React.useRef(false);
  const mounted = React.useRef(true);
  const timer = useTimeout();

  React.useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // Each rejection reaches one handler, even after the button unmounts.
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the reason goes back to the caller unchanged.
  const deliver = useStableCallback((reason: unknown) => {
    if (onActionError) {
      onActionError(reason);
    } else {
      reportError(reason);
    }
  });

  // After unmount only the owner hears the phase, so a parent's pending flag still clears.
  const enter = useStableCallback((next: ButtonState) => {
    if (mounted.current) {
      changeState(next);
    } else {
      onStateChange?.(next);
    }
  });

  const reset = React.useEffectEvent(() => {
    changeState("idle");
  });

  const resets = !controlled || onStateChange !== undefined;
  const result = state === "success" || state === "error" ? state : undefined;

  React.useEffect(() => {
    if (resets && result !== undefined) {
      timer.start(
        result === "success" ? successDuration : errorDuration,
        reset
      );
    }

    return timer.clear;
  }, [errorDuration, resets, result, successDuration, timer]);

  const locked = state === "loading" || (!controlled && state === "success");

  // Reports a rejection only; the owner of a controlled phase decides what it shows.
  const observe = async (operation: PromiseLike<unknown>) => {
    try {
      await operation;
    } catch (error) {
      deliver(error);
    }
  };

  // Success is entered outside `try`, so an error thrown by an observer is not reported as the
  // action's own failure.
  const settle = async (operation: PromiseLike<unknown>) => {
    try {
      await operation;
    } catch (error) {
      running.current = false;
      deliver(error);
      enter("error");

      return;
    }

    running.current = false;
    enter("success");
  };

  const handleClick = (event: ButtonClickEvent) => {
    if (locked || (!controlled && running.current)) {
      event.preventDefault();

      return;
    }

    if (!onClick) {
      return;
    }

    if (controlled) {
      const operation = onClick(event);

      if (isThenable(operation)) {
        void observe(operation);
      }

      return;
    }

    // Held before the handler runs, so a click it causes cannot start a second operation.
    running.current = true;
    let operation: unknown;

    try {
      operation = onClick(event);
    } catch (error) {
      running.current = false;
      throw error;
    }

    if (!isThenable(operation)) {
      running.current = false;

      return;
    }

    enter("loading");
    void settle(operation);
  };

  return {
    feedback: {
      disabled: disabled === true || locked,
      focusableWhenDisabled: locked || focusableWhenDisabled === true,
      shown: controlled || onClick !== undefined,
      handleClick,
      state,
    },
    props,
  };
};

const ButtonElement = ({
  children,
  className,
  hotkey,
  hotkeyContainer,
  variant = "default",
  size: itemSize,
  feedback,
  loadingLabel,
  successLabel,
  errorLabel,
  "aria-busy": ariaBusy,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: ReturnType<typeof useButtonFeedback>["props"] & {
  feedback: ReturnType<typeof useButtonFeedback>["feedback"];
}) => {
  const inheritedSize = React.useContext(ButtonGroupSizeContext);
  const size = itemSize === undefined ? (inheritedSize ?? "default") : itemSize;
  const iconOnly = size?.startsWith("icon") ?? false;
  const spinnerSize = size === null ? "default" : spinnerSizes[size];
  const labelId = React.useId();
  const { state } = feedback;

  // While a result shows, the idle label keeps naming the button.
  const labelledBy =
    feedback.shown && state !== "idle" && props["aria-label"] === undefined
      ? labelId
      : undefined;

  // Visible text beside the glyph, on buttons wide enough for it.
  const text = (label: string | undefined) => (iconOnly ? null : label);

  const status = {
    error: errorLabel ?? "Failed",
    idle: "",
    loading: loadingLabel ?? "Loading",
    success: successLabel ?? "Success",
  }[state];

  return (
    <ButtonPrimitive
      data-slot="button"
      {...skeletonBlock}
      data-size={size}
      data-variant={variant}
      data-button-state={feedback.shown ? state : undefined}
      aria-labelledby={ariaLabelledBy ?? labelledBy}
      aria-busy={state === "loading" || ariaBusy === true}
      className={cn(
        buttonVariants({ size, variant }),
        // KbdHint hides its badge when Base UI marks the anchor hidden.
        hotkey !== undefined && hotkeyClassName,
        className
      )}
      {...props}
      disabled={feedback.disabled}
      focusableWhenDisabled={feedback.focusableWhenDisabled}
      onClick={feedback.handleClick}
    >
      {feedback.shown ? (
        <>
          {/* The grid fills the button and passes its distribution on, so a caller's justify-*,
              gap and growing children lay out the label as if it were the button's own. */}
          <span className="grid min-w-0 grow grid-cols-[minmax(0,1fr)] items-center [justify-content:inherit] justify-items-center gap-[inherit] *:col-start-1 *:row-start-1 *:flex *:min-w-0 *:items-center *:gap-[inherit]">
            <span
              id={labelId}
              className={feedbackLayerClassName("idle", state, iconOnly)}
            >
              {children}
            </span>
            <span
              aria-hidden
              className={feedbackLayerClassName("loading", state, iconOnly)}
            >
              <Spinner size={spinnerSize} />
              {text(loadingLabel)}
            </span>
            <span
              aria-hidden
              className={feedbackLayerClassName("success", state, iconOnly)}
            >
              <Icon name="check" />
              {text(successLabel)}
            </span>
            <span
              aria-hidden
              className={feedbackLayerClassName("error", state, iconOnly)}
            >
              <Icon name="alert-01" className="text-error" />
              {text(errorLabel)}
            </span>
          </span>
          <output className="sr-only">{status}</output>
        </>
      ) : (
        children
      )}
      {hotkey !== undefined && (
        <KbdHint hotkey={hotkey} container={hotkeyContainer} />
      )}
    </ButtonPrimitive>
  );
};

const ActionButton = (buttonProps: ButtonProps) => {
  const { feedback, props } = useButtonFeedback(buttonProps);

  return <ButtonElement {...props} feedback={feedback} />;
};

const HotkeyActionButton = ({
  "aria-keyshortcuts": ariaKeyShortcuts,
  ref,
  ...buttonProps
}: ButtonProps) => {
  const { feedback, props } = useButtonFeedback(buttonProps);

  const binding = useButtonHotkey(
    props.hotkey,
    !feedback.disabled,
    props["aria-label"] ?? props.title
  );

  return (
    <ButtonHotkeyContext.Provider value={props.hotkey}>
      <ButtonElement
        {...props}
        feedback={feedback}
        aria-keyshortcuts={ariaKeyShortcuts ?? binding.ariaKeyShortcuts}
        ref={useMergedRefs(ref, binding.ref)}
      />
    </ButtonHotkeyContext.Provider>
  );
};

/**
 * A button. When `onClick` returns a promise, the spinner, check or error icon replace the label
 * in place, so the button keeps its width, and one polite status announces each change. Pass
 * `state` when the action's owner, such as a form, lives above the button.
 *
 * Given Router's link options it is a link that looks like a button: `to` names a route, which
 * preloads ahead of the click, and `href` a fully built or external URL.
 */
function Button<
  TRouter extends AnyRouter = RegisteredRouter,
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = "",
>(
  props: (
    | (LinkTargetProps<TRouter, TFrom, TTo, TMaskFrom, TMaskTo> & {
        to: string;
      })
    | HrefTargetProps
  ) &
    ButtonOwnProps & { children?: React.ReactNode }
): React.ReactElement;

// The button signature comes last, so `ComponentProps<typeof Button>` reads a button's props.
function Button(props: ButtonProps): React.ReactElement;

function Button(props: ButtonProps | ButtonLinkProps) {
  // Only a button given `hotkey` registers and follows shortcuts, so the others never re-render
  // for them. Testing the prop's presence keeps the element mounted while its value comes and goes.
  const bound = "hotkey" in props;

  if (hasLinkTarget(props)) {
    return bound ? <HotkeyButtonLink {...props} /> : <ButtonLink {...props} />;
  }

  return bound ? (
    <HotkeyActionButton {...props} />
  ) : (
    <ActionButton {...props} />
  );
}

/** Labels a shortcut inside a button. Without `hotkey`, it labels the hotkey of its button. */
const ButtonShortcut = ({
  className,
  hotkey,
  ...props
}: React.ComponentProps<typeof Kbd>) => {
  const buttonHotkey = React.useContext(ButtonHotkeyContext);

  return (
    <span
      data-slot="button-shortcut"
      className="ms-1.5 -me-(--button-shortcut-inset) inline-flex shrink-0"
    >
      <Kbd
        aria-hidden
        hotkey={hotkey ?? buttonHotkey}
        className={cn(
          "group-data-[size=xs]/button:h-4 group-data-[size=xs]/button:min-w-4 group-data-[size=xs]/button:text-control-sm",
          className
        )}
        {...props}
      />
    </span>
  );
};

export { Button, ButtonShortcut };

export type { ButtonProps, ButtonState };
