import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

import {
  addDays,
  addMonths,
  addYears,
  createCalendarSystem,
  isSameDay,
  monthsOfYear,
  pickRange,
  positionIn,
  startOfDay,
  startOfMonth,
  weeksOf,
} from "./core";
import type {
  CalendarSystem,
  CalendarSystemOptions,
  DateRange,
  RangePosition,
} from "./core";

type CalendarMode = "multiple" | "range" | "single";

/** The value each mode holds. */
interface CalendarValues {
  multiple: readonly Date[];
  range: DateRange | null;
  single: Date | null;
}

type CalendarValueChangeDetails = ChangeDetails<"day-press">;

type CalendarMonthChangeDetails = ChangeDetails<
  "next-press" | "previous-press" | "select"
>;

interface CalendarDayState extends StateValues {
  disabled: boolean;
  /** Whether the day belongs to the month before or after. */
  outside: boolean;
  /** Where the day stands in the chosen range, or `none`. */
  range: RangePosition | "none";
  selected: boolean;
  today: boolean;
}

interface CalendarContext {
  dayState: (date: Date) => CalendarDayState;
  isDisabled: boolean;
  maxMonth: Date | null;
  minMonth: Date | null;
  month: Date;
  press: (date: Date, event: GestureResponderEvent) => void;
  setMonth: (
    month: Date,
    reason: CalendarMonthChangeDetails["reason"],
    event?: GestureResponderEvent
  ) => void;
  system: CalendarSystem;
}

const [Context, useCalendar] =
  createPartContext<CalendarContext>("Calendar.Root");

const [DayContext, useDay] = createPartContext<{
  date: Date;
  state: CalendarDayState;
}>("Calendar.Day");

interface CalendarRootProps<TMode extends CalendarMode = "single">
  extends ViewPartProps, CalendarSystemOptions {
  /** The month shown first. By default the one of the value, or today's. */
  defaultMonth?: Date | undefined;
  defaultValue?: CalendarValues[TMode] | undefined;
  /** Disables every day, or those the function returns `true` for. @default false */
  disabled?: boolean | ((date: Date) => boolean) | undefined;
  /** The last month to show. */
  endMonth?: Date | undefined;
  /** What a press picks: one day, several, or a range. @default "single" */
  mode?: TMode | undefined;
  /** The month on screen, as any day in it. */
  month?: Date | undefined;
  onMonthChange?:
    | ((month: Date, details: CalendarMonthChangeDetails) => void)
    | undefined;
  onValueChange?:
    | ((
        value: CalendarValues[TMode],
        details: CalendarValueChangeDetails
      ) => void)
    | undefined;
  /** The first month to show. */
  startMonth?: Date | undefined;
  value?: CalendarValues[TMode] | undefined;
}

type AnyValue = CalendarValues[CalendarMode];

const firstDateOf = (value: AnyValue | undefined): Date | undefined => {
  if (value === null || value === undefined || value instanceof Date) {
    return value ?? undefined;
  }

  return "from" in value ? value.from : value[0];
};

/** The chosen days of a value that is not a range. */
const daysIn = (value: Date | readonly Date[]): readonly Date[] =>
  value instanceof Date ? [value] : value;

const pick = (mode: CalendarMode, value: AnyValue, date: Date): AnyValue => {
  if (mode === "single") {
    return date;
  }

  const isRange = value !== null && "from" in value;

  if (mode === "range") {
    return pickRange(isRange ? value : null, date);
  }

  const days = value === null || isRange ? [] : daysIn(value);
  const rest = days.filter((day) => !isSameDay(day, date));

  return rest.length < days.length ? rest : [...days, date];
};

const stateIn = (value: AnyValue, date: Date) => {
  if (value === null) {
    return { range: "none", selected: false } as const;
  }

  if ("from" in value) {
    const position = positionIn(value, date);

    return { range: position ?? "none", selected: position !== null } as const;
  }

  return {
    range: "none",
    selected: daysIn(value).some((day) => isSameDay(day, date)),
  } as const;
};

/** Holds the value and the month on screen. */
// oxlint-disable-next-line complexity -- the defaults of its props count as branches.
const Root = <TMode extends CalendarMode = "single">({
  calendar,
  defaultMonth,
  defaultValue,
  disabled = false,
  endMonth,
  locale,
  mode: modeProp,
  month: monthProp,
  onMonthChange,
  onValueChange,
  startMonth,
  value: valueProp,
  weekStartsOn,
  ...props
}: CalendarRootProps<TMode>) => {
  const mode: CalendarMode = modeProp ?? "single";

  const system = React.useMemo(
    () => createCalendarSystem({ calendar, locale, weekStartsOn }),
    [calendar, locale, weekStartsOn]
  );

  const [value, setValue] = useControlledState<AnyValue, "day-press">({
    defaultValue: defaultValue ?? (mode === "multiple" ? [] : null),
    onChange: (next, details) => {
      // SAFETY: `mode` decides the shape of the value, here and in its type.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above.
      onValueChange?.(next as CalendarValues[TMode], details);
    },
    value: valueProp,
  });

  const [anyDayOfMonth, setMonth] = useControlledState<
    Date,
    CalendarMonthChangeDetails["reason"]
  >({
    defaultValue: () => defaultMonth ?? firstDateOf(value) ?? new Date(),
    onChange: onMonthChange,
    value: monthProp,
  });

  const month = startOfMonth(system, anyDayOfMonth);
  const [today] = React.useState(() => new Date());

  const isDayDisabled = (date: Date) =>
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- `disabled` is a flag or a function, as on the web.
    typeof disabled === "function" ? disabled(date) : disabled;

  const context: CalendarContext = {
    dayState: (date) => ({
      ...stateIn(value, date),
      disabled: isDayDisabled(date),
      outside: !isSameDay(startOfMonth(system, date), month),
      today: isSameDay(date, today),
    }),
    isDisabled: disabled === true,
    maxMonth: endMonth === undefined ? null : startOfMonth(system, endMonth),
    minMonth:
      startMonth === undefined ? null : startOfMonth(system, startMonth),
    press: (date, event) => {
      setValue(pick(mode, value, date), "day-press", event);
    },
    setMonth: (next, reason, event) => {
      setMonth(next, reason, event);
    },
    month,
    system,
  };

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- the value and the month live here, so a render here is a change for every day.
    <Context.Provider value={context}>
      <Part as="view" props={props} state={{}} />
    </Context.Provider>
  );
};

type CalendarNavigationProps = Omit<
  PressablePartProps<{ disabled: boolean }>,
  "disabled"
>;

/** Shows the month before. */
const Previous = (props: CalendarNavigationProps) => {
  const { isDisabled, minMonth, month, setMonth, system } =
    useCalendar("Calendar.Previous");

  const disabled = isDisabled || (minMonth !== null && month <= minMonth);

  return (
    <Part
      as="pressable"
      own={{
        onPress: (event: GestureResponderEvent) => {
          setMonth(addMonths(system, month, -1), "previous-press", event);
        },
        role: "button",
        disabled,
      }}
      props={props}
      state={{ disabled }}
    />
  );
};

/** Shows the month after. */
const Next = (props: CalendarNavigationProps) => {
  const { isDisabled, maxMonth, month, setMonth, system } =
    useCalendar("Calendar.Next");

  const disabled = isDisabled || (maxMonth !== null && month >= maxMonth);

  return (
    <Part
      as="pressable"
      own={{
        onPress: (event: GestureResponderEvent) => {
          setMonth(addMonths(system, month, 1), "next-press", event);
        },
        role: "button",
        disabled,
      }}
      props={props}
      state={{ disabled }}
    />
  );
};

/** The month and year on screen. Screen readers say them when they change. */
const Caption = (props: Omit<TextPartProps, "children">) => {
  const { month, system } = useCalendar("Calendar.Caption");

  return (
    <Part
      as="text"
      own={{ "aria-live": "polite", role: "heading" }}
      props={{ ...props, children: system.formatMonth(month) }}
      state={{}}
    />
  );
};

interface CalendarWeekdaysProps extends Omit<ViewPartProps, "children"> {
  /** Renders one weekday's short name. The date is that day of the first week, for a `key`. */
  children: (weekday: string, date: Date) => React.ReactNode;
}

/** The names of the weekdays. Hidden from screen readers, since every day says its own. */
const Weekdays = ({ children, ...props }: CalendarWeekdaysProps) => {
  const { month, system } = useCalendar("Calendar.Weekdays");
  const [week = []] = weeksOf(system, month);

  return (
    <Part
      as="view"
      own={{
        "aria-hidden": true,
        importantForAccessibility: "no-hide-descendants",
      }}
      props={{
        ...props,
        children: week.map((date): React.ReactNode =>
          children(system.formatWeekday(date, "narrow"), date)
        ),
      }}
      state={{}}
    />
  );
};

interface CalendarWeeksProps {
  /** Renders one week from its seven days. */
  children: (days: Date[], index: number) => React.ReactNode;
}

/** The weeks of the month on screen. Renders no element of its own. */
const Weeks = ({ children }: CalendarWeeksProps) => {
  const { month, system } = useCalendar("Calendar.Weeks");

  return weeksOf(system, month).map((days, index): React.ReactNode =>
    children(days, index)
  );
};

interface CalendarDayProps extends Omit<
  PressablePartProps<CalendarDayState>,
  "disabled"
> {
  date: Date;
}

/** One day to pick. */
const Day = ({ date, ...props }: CalendarDayProps) => {
  const { dayState, press, system } = useCalendar("Calendar.Day");
  const state = dayState(date);

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- a day renders again only with the whole month.
    <DayContext.Provider value={{ date, state }}>
      <Part
        as="pressable"
        own={{
          "aria-label": system.formatLabel(date),
          "aria-selected": state.selected,
          disabled: state.disabled,
          onPress: (event: GestureResponderEvent) => {
            press(date, event);
          },
          role: "button",
        }}
        props={props}
        state={state}
      />
    </DayContext.Provider>
  );
};

/** The number of its day, in the locale's digits. */
const DayText = (props: Omit<TextPartProps<CalendarDayState>, "children">) => {
  const { system } = useCalendar("Calendar.DayText");
  const { date, state } = useDay("Calendar.DayText");

  return (
    <Part
      as="text"
      props={{ ...props, children: system.formatDay(date) }}
      state={state}
    />
  );
};

/** A mark on today. Renders nothing on other days. */
const TodayMark = (props: ViewPartProps<CalendarDayState>) => {
  const { state } = useDay("Calendar.TodayMark");

  return state.today ? <Part as="view" props={props} state={state} /> : null;
};

interface CalendarMonthOption {
  disabled: boolean;
  label: string;
  /** The first day of the month to show. */
  month: Date;
}

/** How many years to offer before this one when the calendar has no `startMonth`. */
const yearsBack = 100;

/** The months and years to jump to, for menus in place of the caption. */
const useCalendarMonths = () => {
  const { maxMonth, minMonth, month, setMonth, system } =
    useCalendar("useCalendarMonths");

  const isOutOfReach = (candidate: Date) =>
    (minMonth !== null && candidate < minMonth) ||
    (maxMonth !== null && candidate > maxMonth);

  const months: CalendarMonthOption[] = monthsOfYear(system, month).map(
    (candidate) => ({
      disabled: isOutOfReach(candidate),
      label: system.formatMonthName(candidate),
      month: candidate,
    })
  );

  /** This month in every year that may be shown, oldest first. */
  const getYears = (): CalendarMonthOption[] => {
    const today = new Date();
    const first = minMonth ?? addYears(system, today, -yearsBack);
    const last = maxMonth ?? (today > month ? today : month);

    const isYearOf = (candidate: Date, limit: Date) =>
      system.formatYear(candidate) === system.formatYear(limit);

    const optionOf = (candidate: Date): CalendarMonthOption => {
      let reachable = candidate;

      if (minMonth !== null && candidate < minMonth) {
        reachable = minMonth;
      } else if (maxMonth !== null && candidate > maxMonth) {
        reachable = maxMonth;
      }

      return {
        disabled: false,
        label: system.formatYear(candidate),
        month: reachable,
      };
    };

    const years = [optionOf(month)];

    for (let count = -1; ; count -= 1) {
      const candidate = addYears(system, month, count);

      if (candidate < first && !isYearOf(candidate, first)) {
        break;
      }

      years.unshift(optionOf(candidate));
    }

    for (let count = 1; ; count += 1) {
      const candidate = addYears(system, month, count);

      if (candidate > last && !isYearOf(candidate, last)) {
        break;
      }

      years.push(optionOf(candidate));
    }

    return years;
  };

  return {
    getYears,
    /** Whether a day belongs to the month on screen. */
    isInMonth: (date: Date) => isSameDay(startOfMonth(system, date), month),
    month,
    months,
    /** The month and the year on screen, on their own. */
    monthLabel: system.formatMonthName(month),
    yearLabel: system.formatYear(month),
    setMonth: (next: Date) => {
      setMonth(next, "select");
    },
  };
};

/** A month of days to pick from, in the calendar of the locale. */
const Calendar = {
  Caption,
  Day,
  DayText,
  Next,
  Previous,
  Root,
  TodayMark,
  Weekdays,
  Weeks,
};

export {
  addDays,
  Calendar,
  Context as CalendarContext,
  createCalendarSystem,
  isSameDay,
  startOfDay,
  useCalendarMonths,
};

export type {
  CalendarDayProps,
  CalendarDayState,
  CalendarMode,
  CalendarMonthChangeDetails,
  CalendarMonthOption,
  CalendarNavigationProps,
  CalendarRootProps,
  CalendarSystem,
  CalendarValueChangeDetails,
  CalendarValues,
  CalendarWeekdaysProps,
  CalendarWeeksProps,
  DateRange,
};
