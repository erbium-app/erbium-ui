import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import * as React from "react";

import { cn } from "#lib/utils";

import { ToolbarButton } from "./toolbar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./tooltip";

// The first tooltip waits so a pointer crossing the row doesn't trigger one. The provider opens the
// next ones at once, for as long as the pointer stays among the actions.
const messageActionTooltipDelay = 400;

/*
 * A message footer sits loose under its bubble, like the header above it, so it owns no surface:
 * no fill and no divider. `bg-footer` with a carved top edge is for a footer attached to a card.
 */
const messageFooterClassName =
  "flex max-w-full min-w-0 items-center px-3 text-metadata font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end";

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
      "group/message relative flex w-full min-w-0 gap-related text-caption data-[align=end]:flex-row-reverse",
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
      "flex w-fit min-w-8 shrink-0 items-center justify-center self-end group-has-data-[slot=message-footer]/message:-translate-y-8",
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
    className={cn(
      "flex max-w-full min-w-0 items-center px-3 text-metadata font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0",
      className
    )}
    {...props}
  />
);

const MessageFooter = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="message-footer"
    className={cn(messageFooterClassName, "py-1", className)}
    {...props}
  />
);

/**
 * The footer as a toolbar of actions on the message. The actions share one tab stop, and the
 * arrow keys move between them, so a long transcript doesn't add a stop per button.
 */
const MessageActions = ({
  className,
  "aria-label": ariaLabel = "Message actions",
  ...props
}: ToolbarPrimitive.Root.Props) => (
  <TooltipProvider delay={messageActionTooltipDelay}>
    <ToolbarPrimitive.Root
      data-slot="message-actions"
      aria-label={ariaLabel}
      // Each button insets its icon by 7px, so 5px of padding lines the icons up with the bubble's text.
      className={cn(messageFooterClassName, "gap-tight px-1.25", className)}
      {...props}
    />
  </TooltipProvider>
);

/**
 * One action on a message: an icon button named by `label`, which is also its tooltip. A disabled
 * action stays in the row and in the tab order, so the row keeps its size and the tooltip can say
 * what the action is.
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
