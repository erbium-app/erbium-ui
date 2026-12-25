import {
  RelativeTime as RelativeTimePrimitive,
  RelativeTimeContext,
  useRelativeTime,
  useTimeZoneMatch,
} from "@erbium-ui/react-native/relative-time";
import type {
  RelativeTimeAbsoluteProps as RelativeTimeAbsolutePrimitiveProps,
  RelativeTimeRootProps,
  RelativeTimeSettings,
} from "@erbium-ui/react-native/relative-time";
import * as React from "react";

import { TextClassContext } from "#components/text-scope";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "./popover";
import type { PopoverContentProps } from "./popover";
import { Text } from "./text";

const zoneDateFormat: Intl.DateTimeFormatOptions = {
  dateStyle: "medium",
  timeStyle: "medium",
};

const titleDateFormat: Intl.DateTimeFormatOptions = { dateStyle: "full" };

const defaultZones = ["UTC"];
const noZones: readonly string[] = [];

const RelativeTimeProvider = RelativeTimePrimitive.Provider;

type RelativeTimeProps = Omit<RelativeTimeRootProps, "className"> & {
  className?: string | undefined;
};

/** A live text such as "3 hours ago", in the style of the text around it. */
const RelativeTime = ({ className, ...props }: RelativeTimeProps) => (
  <RelativeTimePrimitive.Root
    {...props}
    className={cn(
      React.useContext(TextClassContext),
      "tabular-nums",
      className
    )}
  />
);

type RelativeTimeAbsoluteProps = Omit<
  RelativeTimeAbsolutePrimitiveProps,
  "className"
> & { className?: string | undefined };

/** The exact date and time. */
const RelativeTimeAbsolute = ({
  className,
  ...props
}: RelativeTimeAbsoluteProps) => (
  <RelativeTimePrimitive.Absolute
    {...props}
    className={cn(
      React.useContext(TextClassContext),
      "tabular-nums",
      className
    )}
  />
);

interface RelativeTimeZoneProps extends Omit<BoxProps, "children"> {
  dateFormat?: Intl.DateTimeFormatOptions | undefined;
  /** Leaves the row out when this zone is as far from UTC as one of these. */
  hideIfSameAs?: readonly string[] | undefined;
  /** In place of the zone's name, such as a city. */
  label?: string | undefined;
  /** An IANA zone. By default the device's. */
  timeZone?: string | undefined;
}

/** The moment in one time zone. */
const RelativeTimeZone = ({
  className,
  dateFormat = zoneDateFormat,
  hideIfSameAs = noZones,
  label,
  timeZone,
  ...props
}: RelativeTimeZoneProps) =>
  useTimeZoneMatch(hideIfSameAs, { timeZone }) ? null : (
    <Box
      accessible
      {...props}
      className={cn("flex-row justify-between gap-group", className)}
    >
      {label === undefined ? (
        <RelativeTimePrimitive.TimeZoneName
          className="text-caption text-muted-foreground"
          timeZone={timeZone}
        />
      ) : (
        <Text className="text-muted-foreground">{label}</Text>
      )}
      <RelativeTimeAbsolute dateFormat={dateFormat} timeZone={timeZone} />
    </Box>
  );

interface RelativeTimeZoneListProps extends BoxProps {
  /**
   * Zones listed after the device's, which is left out when it repeats one of them.
   * @default ["UTC"]
   */
  timeZones?: readonly string[] | undefined;
}

const RelativeTimeZoneList = ({
  children,
  className,
  timeZones = defaultZones,
  ...props
}: RelativeTimeZoneListProps) => (
  <Box {...props} className={cn("gap-tight text-caption", className)}>
    {children ?? (
      <>
        <RelativeTimeZone hideIfSameAs={timeZones} />
        {timeZones.map((timeZone) => (
          <RelativeTimeZone key={timeZone} timeZone={timeZone} />
        ))}
      </>
    )}
  </Box>
);

/** The relative time as a button that opens the card. */
const RelativeTimeCardTrigger = ({
  children,
  ...props
}: React.ComponentProps<typeof PopoverTrigger>) => (
  <PopoverTrigger hitSlop={12} {...props}>
    {children ?? (
      <RelativeTime className="underline decoration-muted-foreground decoration-dotted" />
    )}
  </PopoverTrigger>
);

const RelativeTimeCardContent = ({
  children,
  className,
  contexts = [],
  ...props
}: PopoverContentProps) => (
  <PopoverContent
    {...props}
    className={cn("w-auto min-w-56", className)}
    // A portal renders elsewhere, so the settings are carried into it.
    contexts={[RelativeTimeContext, ...contexts]}
  >
    {children ?? (
      <>
        <PopoverTitle
          className="text-control"
          render={<RelativeTimeAbsolute dateFormat={titleDateFormat} />}
        />
        <RelativeTimeZoneList />
      </>
    )}
  </PopoverContent>
);

interface RelativeTimeCardProps
  extends
    RelativeTimeSettings,
    Pick<
      React.ComponentProps<typeof Popover>,
      "defaultOpen" | "onOpenChange" | "open"
    > {
  /** A trigger and content of your own. Without them the card renders both. */
  children?: React.ReactNode;
}

/** A relative time that opens a card with the exact moment. */
const RelativeTimeCard = ({
  children,
  defaultOpen,
  onOpenChange,
  open,
  ...settings
}: RelativeTimeCardProps) => (
  <RelativeTimeProvider {...settings}>
    <Popover defaultOpen={defaultOpen} onOpenChange={onOpenChange} open={open}>
      {children ?? (
        <>
          <RelativeTimeCardTrigger />
          <RelativeTimeCardContent />
        </>
      )}
    </Popover>
  </RelativeTimeProvider>
);

export {
  RelativeTime,
  RelativeTimeAbsolute,
  RelativeTimeCard,
  RelativeTimeCardContent,
  RelativeTimeCardTrigger,
  RelativeTimeProvider,
  RelativeTimeZone,
  RelativeTimeZoneList,
  useRelativeTime,
};

export type {
  RelativeTimeAbsoluteProps,
  RelativeTimeCardProps,
  RelativeTimeProps,
  RelativeTimeZoneListProps,
  RelativeTimeZoneProps,
};
