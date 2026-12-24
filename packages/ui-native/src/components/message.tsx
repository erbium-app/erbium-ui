import { Toolbar as ToolbarPrimitive } from "@erbium-ui/react-native/toolbar";
import type { ToolbarRootProps } from "@erbium-ui/react-native/toolbar";
import * as React from "react";

import { scoped } from "#components/text-scope";
import { MessageContext } from "#lib/message-context";
import type { BubbleKind } from "#lib/message-context";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import type { ButtonProps } from "./button";
import { ToolbarButton } from "./toolbar";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/* A header or footer has no surface. It lines up with the text of a filled bubble, and with the
   message's edge otherwise. */
const edgeClassName =
  "flex-row items-center text-metadata font-sans-medium text-muted-foreground";

const footerClassName = "min-h-10";

const MessageGroup = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("gap-related", className)} />
);

interface MessageProps extends BoxProps {
  align?: "end" | "start" | undefined;
}

/** One turn: who said it, what they said, and what can be done with it. */
const Message = ({ align = "start", className, ...props }: MessageProps) => {
  const [bubble, setBubble] = React.useState<BubbleKind | null>(null);
  const [footers, setFooters] = React.useState(0);

  const holdBubble = React.useCallback((kind: BubbleKind) => {
    setBubble(kind);

    return () => {
      setBubble(null);
    };
  }, []);

  const holdFooter = React.useCallback(() => {
    setFooters((count) => count + 1);

    return () => {
      setFooters((count) => count - 1);
    };
  }, []);

  const context = React.useMemo(
    () => ({ hasFooter: footers > 0, align, bubble, holdBubble, holdFooter }),
    [align, bubble, footers, holdBubble, holdFooter]
  );

  return (
    <MessageContext.Provider value={context}>
      <Box
        {...props}
        className={cn(
          "w-full gap-related text-caption",
          align === "end" ? "flex-row-reverse" : "flex-row",
          className
        )}
      />
    </MessageContext.Provider>
  );
};

/** Stands beside the bottom of the bubble, above the footer when there is one. */
const MessageAvatar = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "min-w-8 shrink-0 items-center justify-center self-end",
      React.useContext(MessageContext)?.hasFooter === true && "mb-12",
      className
    )}
  />
);

const MessageContent = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("flex-1 gap-related", className)} />
);

const useEdgeClassName = () => {
  const message = React.useContext(MessageContext);

  return cn(
    edgeClassName,
    message?.bubble === "filled" && "px-3",
    message?.align === "end" && "self-end"
  );
};

const MessageHeader = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn(useEdgeClassName(), className)} />
);

const useHeldFooter = () => {
  const holdFooter = React.useContext(MessageContext)?.holdFooter;

  React.useLayoutEffect(() => holdFooter?.(), [holdFooter]);
};

const MessageFooter = ({ className, ...props }: BoxProps) => {
  useHeldFooter();

  return (
    <Box
      {...props}
      className={cn(useEdgeClassName(), footerClassName, className)}
    />
  );
};

/** The status of a reply, in the words of TanStack AI and the AI SDK. */
type ResponseStatus = "error" | "ready" | "streaming" | "submitted";

interface MessageActionsProps extends Styled<ToolbarRootProps> {
  /**
   * The reply's status. While it is `submitted` or `streaming` the actions keep their room but
   * cannot be seen or reached.
   */
  status?: ResponseStatus | undefined;
}

/** The footer as a toolbar of actions on the message. */
const MessageActions = ({
  children,
  className,
  status = "ready",
  ...props
}: MessageActionsProps) => {
  const busy = status === "streaming" || status === "submitted";
  const edge = useEdgeClassName();
  const isFilled = React.useContext(MessageContext)?.bubble === "filled";
  useHeldFooter();

  return (
    <ToolbarPrimitive.Root
      aria-hidden={busy}
      aria-label="Message actions"
      importantForAccessibility={busy ? "no-hide-descendants" : "auto"}
      pointerEvents={busy ? "none" : "auto"}
      {...props}
      {...scoped(
        cn(
          edge,
          footerClassName,
          // An icon stands inside its button, so the button moves out to line the icon up.
          isFilled ? "px-0.5" : "-mx-2.5",
          "gap-tight",
          busy && "opacity-0",
          className
        ),
        children
      )}
    />
  );
};

interface MessageActionProps extends Omit<ButtonProps, "aria-label" | "size"> {
  /** The name of the action. A long press shows it. */
  label: string;
}

/** One action, as an icon named by `label`. */
const MessageAction = ({ label, ...props }: MessageActionProps) => (
  <Tooltip>
    <TooltipTrigger
      render={<ToolbarButton aria-label={label} size="icon" {...props} />}
    />
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

export {
  Message,
  MessageAction,
  MessageActions,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
};

export type {
  MessageActionProps,
  MessageActionsProps,
  MessageProps,
  ResponseStatus,
};
