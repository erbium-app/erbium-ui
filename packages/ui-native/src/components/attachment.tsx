import * as React from "react";
import { Pressable, ScrollView, View } from "react-native";
import type { PressableProps, ScrollViewProps } from "react-native";

import { Pulse } from "#components/pulse";
import { scoped } from "#components/text-scope";
import { splitChildren } from "#lib/children";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Icon } from "./icon";
import { Text } from "./text";
import type { TextProps } from "./text";

const sizes = {
  default: {
    cardClassName: "gap-related px-2.5 py-2 text-caption",
    className: "rounded-xl",
    mediaClassName: "size-10 rounded-lg",
    tileClassName: "size-14",
  },
  sm: {
    cardClassName: "gap-related px-2 py-1.5 text-metadata",
    className: "rounded-xl",
    mediaClassName: "size-8 rounded-lg",
    tileClassName: "size-11",
  },
  xs: {
    cardClassName: "gap-tight px-1.5 py-1 text-metadata",
    className: "rounded-lg",
    mediaClassName: "size-7 rounded-md",
    tileClassName: "size-9",
  },
};

type AttachmentSize = keyof typeof sizes;

type AttachmentState = "done" | "error" | "processing" | "uploading";

interface AttachmentContextValue {
  /** Whether only media is shown. */
  isTile: boolean;
  size: AttachmentSize;
  state: AttachmentState;
}

const AttachmentContext = React.createContext<AttachmentContextValue>({
  isTile: false,
  size: "default",
  state: "done",
});

const isBusy = (state: AttachmentState) =>
  state === "processing" || state === "uploading";

interface AttachmentProps extends BoxProps {
  size?: AttachmentSize | undefined;
  state?: AttachmentState | undefined;
}

/**
 * A file or picture. With an `AttachmentContent` directly inside it is a card, and with media alone
 * a square tile. An `AttachmentRemove` sits on the corner.
 */
const Attachment = ({
  children,
  className,
  size = "default",
  state = "done",
  ...props
}: AttachmentProps) => {
  const isTile = splitChildren(children, AttachmentContent).parts.length === 0;

  const context = React.useMemo(
    () => ({ isTile, size, state }),
    [isTile, size, state]
  );

  return (
    <AttachmentContext.Provider value={context}>
      <Box
        aria-busy={isBusy(state)}
        data-invalid={state === "error"}
        {...props}
        className={cn(
          "max-w-full shrink-0 flex-row items-center self-start surface-panel text-card-foreground",
          sizes[size].className,
          isTile
            ? cn("justify-center", sizes[size].tileClassName)
            : cn("min-w-40", sizes[size].cardClassName),
          state === "error" && "border border-error/30",
          className
        )}
      >
        {children}
      </Box>
    </AttachmentContext.Provider>
  );
};

interface AttachmentMediaProps extends BoxProps {
  variant?: "icon" | "image" | undefined;
}

/** The file's icon or the picture itself. A picture stays faded until its upload is done. */
const AttachmentMedia = ({
  children,
  className,
  variant = "icon",
  ...props
}: AttachmentMediaProps) => {
  const { isTile, size, state } = React.useContext(AttachmentContext);

  return (
    <Box
      iconClassName={size === "xs" ? "size-3.5" : "size-4"}
      {...props}
      className={cn(
        "shrink-0 items-center justify-center overflow-hidden bg-muted text-foreground",
        sizes[size].mediaClassName,
        isTile && cn("size-full", sizes[size].className),
        state === "error" && "bg-error/10 text-error",
        variant === "image" && state !== "done" && "opacity-60",
        className
      )}
    >
      {children}
      {variant === "image" ? (
        <View
          className={cn(
            "border-image-hairline absolute inset-0 border",
            isTile ? sizes[size].className : sizes[size].mediaClassName,
            "size-full"
          )}
          pointerEvents="none"
        />
      ) : null}
    </Box>
  );
};

const AttachmentContent = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("shrink grow", className)} />
);

interface AttachmentTitleProps extends Omit<TextProps, "children"> {
  children: string;
}

/** The file's name, cut in its middle so the extension stays in view. */
const AttachmentTitle = ({ className, ...props }: AttachmentTitleProps) => (
  <Pulse active={isBusy(React.useContext(AttachmentContext).state)}>
    <Text
      ellipsizeMode="middle"
      numberOfLines={1}
      {...props}
      className={cn("font-sans-medium", className)}
    />
  </Pulse>
);

const AttachmentDescription = ({ className, ...props }: TextProps) => (
  <Text
    numberOfLines={1}
    {...props}
    className={cn(
      "mt-0.5 text-metadata text-muted-foreground",
      React.useContext(AttachmentContext).state === "error" && "text-error",
      className
    )}
  />
);

const AttachmentActions = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "z-20 shrink-0 flex-row items-center",
      React.useContext(AttachmentContext).isTile &&
        "absolute inset-0 justify-center",
      className
    )}
  />
);

const AttachmentAction = ({
  size = "icon-xs",
  variant = "ghost",
  ...props
}: ButtonProps) => <Button size={size} variant={variant} {...props} />;

/** Opens the attachment. Empty it covers the whole card; around the media it takes its place. */
const AttachmentTrigger = ({
  children,
  className,
  ...props
}: Styled<PressableProps>) => (
  <Pressable
    role="button"
    {...props}
    {...scoped(
      cn(
        children === undefined
          ? "absolute inset-0 z-10 rounded-xl active:bg-accent"
          : "shrink-0 active:opacity-60",
        className
      ),
      children
    )}
  />
);

/** A round button on the corner. */
const AttachmentRemove = ({
  children,
  className,
  ...props
}: Styled<PressableProps>) => (
  <Pressable
    aria-label="Remove"
    hitSlop={hitSlopFor(20, true)}
    role="button"
    {...props}
    {...scoped(
      cn(
        "absolute -inset-e-1.5 -top-1.5 z-30 size-5 items-center justify-center rounded-full surface-control text-muted-foreground",
        className
      ),
      children ?? <Icon name="x" />,
      "size-3"
    )}
  />
);

interface AttachmentGroupProps extends Omit<ScrollViewProps, "className"> {
  /** Classes for the row inside the scroll view. */
  className?: string | undefined;
}

/** Attachments in a row that scrolls sideways. */
const AttachmentGroup = ({
  children,
  className,
  ...props
}: AttachmentGroupProps) => (
  <ScrollView
    className="-mx-1 grow-0"
    // Room for the rims, shadows and remove buttons, which stand outside the cards.
    contentContainerClassName={cn("gap-related p-1 pe-2 pt-2", className)}
    horizontal
    keyboardShouldPersistTaps="handled"
    showsHorizontalScrollIndicator={false}
    {...props}
  >
    {children}
  </ScrollView>
);

export {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
};

export type { AttachmentProps, AttachmentSize, AttachmentState };
