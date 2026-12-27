import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import type { SessionItem, SessionView } from "@erbium-ui/react/session";
import * as React from "react";

import { settledClassName } from "#classes/settled";
import { cn } from "#lib/utils";

import { ToolbarButton } from "./toolbar";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/*
 * A header or footer sits loose beside its bubble, so it owns no surface: no fill and no divider.
 * `bg-footer` with a carved top edge is for a footer attached to a card. It lines up with the
 * bubble's text: inset by the bubble's padding, flush where there is no bubble or a ghost one.
 */
const messageEdgeClassName =
  "flex max-w-full min-w-0 items-center px-3 text-metadata font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-not-has-data-[slot=bubble]/message:px-0";

/*
 * Every footer is one height, whether it holds a line of text or a row of actions, so the row can
 * stand in for the other without moving the transcript, and the avatar knows how far to rise.
 */
const messageFooterClassName = `${messageEdgeClassName} min-h-(--message-footer-height) group-data-[align=end]/message:justify-end`;

const MessageGroup = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="message-group"
    className={cn("flex min-w-0 flex-col gap-related", className)}
    {...props}
  />
);

const Message = ({
  className,
  align = "start",
  ...props
}: React.ComponentProps<"div"> & { align?: "start" | "end" }) => (
  <div
    data-slot="message"
    data-align={align}
    className={cn(
      // The footer fits a control and its padding; an action's icon sits this far inside its box.
      "group/message relative flex w-full min-w-0 gap-related text-caption [--message-action-inset:calc((var(--control-height)-0.875rem)/2)] [--message-footer-height:calc(var(--control-height)+0.5rem)] data-[align=end]:flex-row-reverse",
      className
    )}
    {...props}
  />
);

const MessageAvatar = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="message-avatar"
    className={cn(
      "flex w-fit min-w-8 shrink-0 items-center justify-center self-end group-has-data-[slot=message-actions]/message:-translate-y-(--message-footer-height) group-has-data-[slot=message-footer]/message:-translate-y-(--message-footer-height)",
      className
    )}
    {...props}
  />
);

const MessageContent = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="message-content"
    className={cn(
      "flex w-full min-w-0 flex-col gap-related wrap-break-word group-data-[align=end]/message:*:data-slot:self-end",
      className
    )}
    {...props}
  />
);

const MessageHeader = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="message-header"
    className={cn(messageEdgeClassName, className)}
    {...props}
  />
);

const MessageFooter = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="message-footer"
    className={cn(messageFooterClassName, className)}
    {...props}
  />
);

const isCopyAction = (child: React.ReactNode) => {
  if (!React.isValidElement<{ label?: unknown }>(child)) {
    return false;
  }

  const { label } = child.props;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- MessageAction labels are strings, so only a string action can be a copy control.
  return typeof label === "string" && /^copy\b/iu.test(label.trim());
};

const isWaitingState = (state: SessionView["state"]) =>
  state === "waitingForPerson" || state === "waitingForChildren";

const latestAttemptBusy = (view: SessionView) =>
  view.state === "working" ||
  isWaitingState(view.state) ||
  view.end?.uncertain === true;

const actionsState = (
  view: SessionView | undefined,
  row: SessionItem | undefined
) => {
  if (view === undefined) {
    return { hideMutating: false, settled: false };
  }

  const relevant = row === undefined || view.turn?.attemptId === row.attemptId;

  const rowLive =
    relevant &&
    row !== undefined &&
    (row.status === "running" || row.status === "streaming");

  return {
    hideMutating: rowLive || (relevant && latestAttemptBusy(view)),
    settled: row?.item?._tag === "Text",
  };
};

/**
 * The footer as a toolbar of actions on the message. The actions share one tab stop, and the
 * arrow keys move between them, so a long transcript doesn't add a stop per button.
 *
 * Pass the session `view` and the `row` the actions belong to: while the row is live or the
 * latest attempt waits or is uncertain, actions that change the conversation step back. Copy
 * stays available on settled text, including historical turns. Without a view the caller decides
 * when the actions show.
 */
const MessageActions = ({
  children,
  className,
  view,
  row,
  "aria-label": ariaLabel = "Message actions",
  ...props
}: ToolbarPrimitive.Root.Props & {
  children: React.ReactNode;
  view?: SessionView | undefined;
  row?: SessionItem | undefined;
}) => {
  const { hideMutating, settled } = actionsState(view, row);
  // oxlint-disable-next-line react/no-react-children -- a toolbar needs its actions flattened so Copy can stay while mutating actions step back.
  const items = React.Children.toArray(children);
  const copyOnly = hideMutating && settled ? items.filter(isCopyAction) : [];
  const busy = hideMutating && copyOnly.length === 0;
  const shown = hideMutating && settled ? copyOnly : items;

  return (
    <ToolbarPrimitive.Root
      data-slot="message-actions"
      data-busy={busy || undefined}
      data-mutating-hidden={hideMutating && !busy ? "" : undefined}
      inert={busy}
      aria-hidden={busy ? true : undefined}
      aria-label={ariaLabel}
      // Each button's icon sits inside its box, so the box takes less padding than the text does, or
      // bleeds past the edge where there is none, and the icons line up with the text.
      className={cn(
        messageFooterClassName,
        settledClassName,
        "gap-tight px-[calc(0.75rem-var(--message-action-inset))] group-not-has-data-[slot=bubble]/message:-mx-(--message-action-inset) group-has-data-[variant=ghost]/message:-mx-(--message-action-inset)",
        className
      )}
      {...props}
    >
      {shown}
    </ToolbarPrimitive.Root>
  );
};

/**
 * One action on a message: an icon button named by `label`, which is also its tooltip. A disabled
 * action, one that does not apply to this message, stays in the row and in the tab order, so the
 * row keeps its size and the tooltip can say what the action is.
 */
const MessageAction = ({
  label,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ToolbarButton>, "aria-label" | "size"> & {
  label: string;
}) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <ToolbarButton
          data-slot="message-action"
          size="icon"
          aria-label={label}
          {...props}
        />
      }
    >
      {children}
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

export {
  MessageAction,
  MessageActions,
  MessageGroup,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
};
