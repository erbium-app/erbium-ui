import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { createContext, use, useEffect, useMemo, useRef } from "react";
import type { ComponentProps } from "react";

import { Button } from "#components/button";
import type { ButtonProps, ButtonState } from "#components/button";
import { Icon } from "#components/icon";
import { Spinner } from "#components/spinner";
import { StatefulIcon } from "#components/stateful-icon";
import { useCopyToClipboard } from "#hooks/use-copy-to-clipboard";
import type {
  CopyToClipboardOptions,
  CopyToClipboardValue,
} from "#hooks/use-copy-to-clipboard";

interface CopyButtonState {
  copied: boolean;
  pending: boolean;
  status: "idle" | "copied" | "error";
  revision: number;
}

const CopyButtonContext = createContext<CopyButtonState | null>(null);

const useCopyButtonState = () => {
  const state = use(CopyButtonContext);

  if (!state) {
    throw new Error("Copy button content must be inside CopyButton.");
  }

  return state;
};

type CopyButtonProps = Omit<
  ComponentProps<"button">,
  "onCopy" | "onError" | "value"
> &
  Pick<
    ButtonProps,
    | "variant"
    | "size"
    | "focusableWhenDisabled"
    | "hotkey"
    | "successLabel"
    | "errorLabel"
  > & {
    /** Fetch content on demand while using the same pending, success and error lifecycle. */
    value: CopyToClipboardValue;
    timeout?: number;
    onCopied?: () => void;
    onError?: CopyToClipboardOptions["onError"];
    render?: useRender.RenderProp<CopyButtonState>;
  };

const CopyButtonIcon = ({
  className,
  "data-icon": placement = "inline-start",
  ...props
}: ComponentProps<"span"> & {
  "data-icon"?: "inline-start" | "inline-end";
}) => {
  const { pending, status } = useCopyButtonState();

  return (
    <span
      aria-hidden="true"
      className={["inline-grid shrink-0 *:col-start-1 *:row-start-1", className]
        .filter(Boolean)
        .join(" ")}
      data-icon={placement}
      {...props}
    >
      {/* Keep the icon mounted so the settled state can animate from the prior state. */}
      <StatefulIcon
        className={pending ? "invisible" : undefined}
        state={status}
        icons={{
          copied: <Icon name="check" />,
          error: <Icon name="cancel-01" />,
          idle: <Icon name="copy" />,
        }}
      />
      {pending && (
        <Spinner
          size="sm"
          className="place-self-center group-[:is([data-size=lg],[data-size=icon-lg])]/button:size-control-icon-lg group-[:is([data-size=xs],[data-size=sm],[data-size=icon-xs],[data-size=icon-sm])]/button:size-control-icon-sm"
        />
      )}
    </span>
  );
};

/**
 * Copies a value and shows the result through `Button`: a spinner while the value is fetched or
 * written, then a check or the error icon until `timeout` passes. Clicking during a result copies
 * again.
 */
const CopyButton = ({
  value,
  timeout,
  onCopied,
  onError,
  successLabel = "Copied",
  errorLabel = "Failed",
  render,
  children,
  onClick,
  disabled,
  focusableWhenDisabled,
  ...props
}: CopyButtonProps) => {
  const clipboard = useCopyToClipboard({ onCopy: onCopied, onError, timeout });
  const { isCopied, isPending, reset, revision, status } = clipboard;
  const iconOnly = children === null || children === undefined;
  const previousValue = useRef(value);
  useEffect(() => {
    if (previousValue.current !== value) {
      previousValue.current = value;
      reset();
    }
  }, [value, reset]);

  const state = useMemo(
    () => ({ copied: isCopied, pending: isPending, revision, status }),
    [isCopied, isPending, revision, status]
  );

  // The clipboard owns the result and its timeout; the button only shows it.
  const phase: ButtonState = isPending
    ? "loading"
    : {
        copied: "success" as const,
        error: "error" as const,
        idle: "idle" as const,
      }[status];

  const defaultSize = iconOnly ? "icon" : "default";

  const element = useRender({
    defaultTagName: "button",
    props: {
      ...mergeProps<"button">(
        {
          "aria-label": iconOnly ? "Copy" : undefined,
          children: children ?? <Icon name="copy" />,
          onClick(event) {
            if (!event.defaultPrevented) {
              void clipboard.copyToClipboard(value);
            }
          },
          type: "button",
        },
        { ...props, onClick }
      ),
      disabled,
      errorLabel,
      focusableWhenDisabled,
      size: render ? props.size : (props.size ?? defaultSize),
      state: phase,
      successLabel,
      variant: render ? props.variant : (props.variant ?? "ghost"),
    },
    render: render ?? <Button />,
    state,
  });

  return <CopyButtonContext value={state}>{element}</CopyButtonContext>;
};

const CopyLabelState = ({
  state,
  children,
  className,
  ...props
}: ComponentProps<"span"> & { state: CopyButtonState["status"] }) => {
  const active = useCopyButtonState().status === state;

  return (
    <span
      {...props}
      aria-hidden={!active}
      data-active={active}
      data-slot={`copy-button-label-${state}`}
      className={[
        "col-start-1 row-start-1 whitespace-nowrap opacity-0 translate-y-1 transition duration-150 data-[active=true]:translate-y-0 data-[active=true]:opacity-100 motion-reduce:transition-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
};

const CopyButtonLabelIdle = ({
  children = "Copy",
  ...props
}: ComponentProps<"span">) => (
  <CopyLabelState {...props} state="idle">
    {children}
  </CopyLabelState>
);

const CopyButtonLabelCopied = ({
  children = "Copied",
  ...props
}: ComponentProps<"span">) => (
  <CopyLabelState {...props} state="copied">
    {children}
  </CopyLabelState>
);

const CopyButtonLabelError = ({
  children = "Failed",
  ...props
}: ComponentProps<"span">) => (
  <CopyLabelState {...props} state="error">
    {children}
  </CopyLabelState>
);

const CopyButtonLabel = ({
  children,
  className,
  ...props
}: ComponentProps<"span">) => (
  <span
    {...props}
    data-slot="copy-button-label"
    className={["inline-grid items-center justify-items-center", className]
      .filter(Boolean)
      .join(" ")}
  >
    {children ?? (
      <>
        <CopyButtonLabelIdle />
        <CopyButtonLabelCopied />
        <CopyButtonLabelError />
      </>
    )}
  </span>
);

export {
  CopyButton,
  CopyButtonIcon,
  CopyButtonLabel,
  CopyButtonLabelIdle,
  CopyButtonLabelCopied,
  CopyButtonLabelError,
};

export type { CopyButtonProps, CopyButtonState };
