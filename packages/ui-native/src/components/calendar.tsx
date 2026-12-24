import {
  Calendar as CalendarPrimitive,
  CalendarContext,
  useCalendarMonths,
} from "@erbium-ui/react-native/calendar";
import type {
  CalendarDayState,
  CalendarMode,
  CalendarRootProps,
} from "@erbium-ui/react-native/calendar";
import { View } from "react-native";

import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Button } from "./button";
import { Icon } from "./icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { Text } from "./text";

const daySurface = ({ range, selected }: CalendarDayState) => {
  if (range === "middle") {
    return "rounded-none bg-secondary active:bg-accent";
  }

  return cn(
    selected ? "bg-primary" : "active:bg-accent",
    range === "start" && "rounded-e-none",
    range === "end" && "rounded-s-none"
  );
};

const dayText = ({ disabled, outside, range, selected }: CalendarDayState) => {
  if (selected && range !== "middle") {
    return "text-primary-foreground";
  }

  return cn(
    outside ? "text-muted-foreground" : "text-foreground",
    disabled && "line-through"
  );
};

/** One day. Today has a dot under its number. */
const CalendarDay = ({ date }: { date: Date }) => (
  <CalendarPrimitive.Day
    className={(state) =>
      cn(
        "h-10 flex-1 items-center justify-center rounded-md data-disabled:opacity-50",
        daySurface(state)
      )
    }
    date={date}
  >
    <CalendarPrimitive.DayText
      className={(state) => cn("text-control-sm tabular-nums", dayText(state))}
    />
    <CalendarPrimitive.TodayMark
      className={({ range, selected }) =>
        cn(
          "absolute bottom-1 size-1 rounded-full",
          selected && range !== "middle"
            ? "bg-primary-foreground"
            : "bg-foreground"
        )
      }
    />
  </CalendarPrimitive.Day>
);

interface MonthItemsProps {
  of: "months" | "years";
}

/** The rows of a menu. Counting the years takes a moment, so it waits until the menu opens. */
const MonthItems = ({ of }: MonthItemsProps) => {
  const { getYears, months } = useCalendarMonths();

  return (of === "months" ? months : getYears()).map((option) => (
    <SelectItem
      disabled={option.disabled}
      key={option.label}
      value={String(option.month.getTime())}
    >
      {option.label}
    </SelectItem>
  ));
};

interface CalendarMenuProps extends MonthItemsProps {
  label: string;
  text: string;
}

const CalendarMenu = ({ label, of, text }: CalendarMenuProps) => {
  const { month, setMonth } = useCalendarMonths();
  const value = String(month.getTime());

  return (
    <Select
      items={[{ label: text, value }]}
      onValueChange={(next) => {
        if (next !== null) {
          setMonth(new Date(Number(next)));
        }
      }}
      value={value}
    >
      <SelectTrigger aria-label={label} size="sm">
        <SelectValue className="grow-0" />
      </SelectTrigger>
      <SelectContent contexts={[CalendarContext]}>
        <MonthItems of={of} />
      </SelectContent>
    </Select>
  );
};

interface CalendarLabels {
  month: string;
  next: string;
  previous: string;
  year: string;
}

const CalendarMenus = ({
  month,
  year,
}: Pick<CalendarLabels, "month" | "year">) => {
  const { monthLabel, yearLabel } = useCalendarMonths();

  return (
    <View className="flex-row gap-tight">
      <CalendarMenu label={month} of="months" text={monthLabel} />
      <CalendarMenu label={year} of="years" text={yearLabel} />
    </View>
  );
};

interface CalendarProps<TMode extends CalendarMode = "single"> extends Omit<
  Styled<CalendarRootProps<TMode>>,
  "children"
> {
  /** What stands between the arrows: the month's name, or menus to jump with. @default "label" */
  captionLayout?: "dropdown" | "label" | undefined;
  /** What screen readers call the controls. */
  labels?: Partial<CalendarLabels> | undefined;
  /** Shows the days that fill the first and last week. @default true */
  showOutsideDays?: boolean | undefined;
}

const DayRow = ({
  days,
  showOutsideDays,
}: {
  days: Date[];
  showOutsideDays: boolean;
}) => {
  const { isInMonth } = useCalendarMonths();

  return (
    <View className="flex-row py-px">
      {days.map((date) =>
        showOutsideDays || isInMonth(date) ? (
          <CalendarDay date={date} key={date.getTime()} />
        ) : (
          <View className="h-10 flex-1" key={date.getTime()} />
        )
      )}
    </View>
  );
};

/** A month of days to pick from. It takes the calendar and the first weekday from the locale. */
const Calendar = <TMode extends CalendarMode = "single">({
  captionLayout = "label",
  className,
  labels,
  showOutsideDays = true,
  ...props
}: CalendarProps<TMode>) => {
  const {
    month = "Month",
    next = "Next month",
    previous = "Previous month",
    year = "Year",
  } = labels ?? {};

  return (
    <CalendarPrimitive.Root<TMode>
      {...props}
      className={cn("w-full max-w-96 gap-related self-center", className)}
    >
      <View className="flex-row items-center justify-between">
        <CalendarPrimitive.Previous
          render={
            <Button
              aria-label={previous}
              hitSlop={hitSlopFor(32, true)}
              size="icon"
              variant="ghost"
            >
              <Icon className="rtl:-scale-x-100" name="chevron-left" />
            </Button>
          }
        />
        {captionLayout === "label" ? (
          <CalendarPrimitive.Caption className="font-sans-medium text-control text-foreground" />
        ) : (
          <CalendarMenus month={month} year={year} />
        )}
        <CalendarPrimitive.Next
          render={
            <Button
              aria-label={next}
              hitSlop={hitSlopFor(32, true)}
              size="icon"
              variant="ghost"
            >
              <Icon className="rtl:-scale-x-100" name="chevron-right" />
            </Button>
          }
        />
      </View>
      <View>
        <CalendarPrimitive.Weekdays className="flex-row">
          {(name, date) => (
            <Text
              className="h-8 flex-1 text-center text-control-sm text-muted-foreground"
              key={date.getDay()}
            >
              {name}
            </Text>
          )}
        </CalendarPrimitive.Weekdays>
        <CalendarPrimitive.Weeks>
          {(days) => (
            <DayRow
              days={days}
              key={days[0]?.getTime()}
              showOutsideDays={showOutsideDays}
            />
          )}
        </CalendarPrimitive.Weeks>
      </View>
    </CalendarPrimitive.Root>
  );
};

export { Calendar };

export type { CalendarLabels, CalendarProps };

export type { DateRange } from "@erbium-ui/react-native/calendar";
