import type { SessionItem, SessionView } from "@erbium-ui/react-native/session";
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

interface MessageActionsProps extends Styled<ToolbarRootProps> {
  /** The session state the message belongs to. Without it the caller decides visibility. */
  view?: SessionView | undefined;
  /** The row the actions belong to. */
  row?: SessionItem | undefined;
}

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

/** The footer as a toolbar of actions on the message. */
const MessageActions = ({
  children,
  className,
  view,
  row,
  ...props
}: MessageActionsProps) => {
  const { hideMutating, settled } = actionsState(view, row);
  // oxlint-disable-next-line react/no-react-children -- a toolbar needs its actions flattened so Copy can stay while mutating actions step back.
  const items = React.Children.toArray(children);
  const copyOnly = hideMutating && settled ? items.filter(isCopyAction) : [];
  const busy = hideMutating && copyOnly.length === 0;
  const shown = hideMutating && settled ? copyOnly : items;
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
        shown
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

export type { MessageActionProps, MessageActionsProps, MessageProps };
