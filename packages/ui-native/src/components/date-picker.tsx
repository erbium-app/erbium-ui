import { createCalendarSystem } from "@erbium-ui/react-native/calendar";
import type {
  CalendarMode,
  CalendarValues,
} from "@erbium-ui/react-native/calendar";
import { useDrawerPopup } from "@erbium-ui/react-native/drawer";
import type { DrawerTriggerProps } from "@erbium-ui/react-native/drawer";
import { useFieldControl } from "@erbium-ui/react-native/field";
import * as React from "react";

import { useJoinedClassName } from "#components/joined";
import { scoped } from "#components/text-scope";
import { buttonIconClassNames } from "#lib/button-variants";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Calendar } from "./calendar";
import type { CalendarProps } from "./calendar";
import { Drawer, DrawerContent, DrawerPanel, DrawerTrigger } from "./drawer";
import type { DrawerPanelProps, DrawerProps } from "./drawer";
import { Icon } from "./icon";
import { Text } from "./text";

type DatePickerMode = Exclude<CalendarMode, "multiple">;

type DatePickerValue = CalendarValues[DatePickerMode];

interface DatePickerContextValue {
  calendar: string | undefined;
  closeOnSelect: boolean;
  disabled: boolean;
  locale: string | undefined;
  mode: DatePickerMode;
  setValue: (value: DatePickerValue) => void;
  /** The value as text, or `null` while there is none. */
  text: string | null;
  value: DatePickerValue;
}

const DatePickerContext = React.createContext<DatePickerContextValue | null>(
  null
);

const useDatePicker = (part: string) => {
  const context = React.useContext(DatePickerContext);

  if (context === null) {
    throw new Error(`${part} must be used inside DatePicker.`);
  }

  return context;
};

const toText = (value: DatePickerValue, format: (date: Date) => string) => {
  if (value === null) {
    return null;
  }

  if (value instanceof Date) {
    return format(value);
  }

  return value.to === undefined
    ? `${format(value.from)} –`
    : `${format(value.from)} – ${format(value.to)}`;
};

interface DatePickerProps<TMode extends DatePickerMode = "single"> extends Omit<
  DrawerProps,
  "defaultSnapPoint" | "onSnapPointChange" | "snapPoint" | "snapPoints"
> {
  /** The calendar, such as `persian`. By default the one the locale uses. */
  calendar?: string | undefined;
  /** Closes the drawer when a day, or the end of a range, is picked. @default true */
  closeOnSelect?: boolean | undefined;
  defaultValue?: CalendarValues[TMode] | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** How the value is written. @default { dateStyle: "medium" } */
  formatOptions?: Intl.DateTimeFormatOptions | undefined;
  /** By default the device's. */
  locale?: string | undefined;
  /** @default "single" */
  mode?: TMode | undefined;
  onValueChange?: ((value: CalendarValues[TMode]) => void) | undefined;
  value?: CalendarValues[TMode] | undefined;
}

const mediumDate: Intl.DateTimeFormatOptions = { dateStyle: "medium" };

/** Picks a date, or a range of dates, from a calendar in a drawer. */
const DatePicker = <TMode extends DatePickerMode = "single">({
  calendar,
  closeOnSelect = true,
  defaultValue,
  disabled = false,
  formatOptions = mediumDate,
  locale,
  mode,
  onValueChange,
  value: valueProp,
  ...props
}: DatePickerProps<TMode>) => {
  const field = useFieldControl();

  const [ownValue, setOwnValue] = React.useState<DatePickerValue>(
    defaultValue ?? null
  );

  // oxlint-disable-next-line typescript/prefer-nullish-coalescing -- `null` is the value of an empty picker, and `undefined` leaves it to the picker.
  const value: DatePickerValue = valueProp === undefined ? ownValue : valueProp;

  const text = React.useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale, {
      ...formatOptions,
      calendar: createCalendarSystem({ calendar, locale }).calendar,
    });

    return toText(value, (date) => formatter.format(date));
  }, [calendar, formatOptions, locale, value]);

  const context: DatePickerContextValue = {
    disabled: disabled || field.state.disabled,
    mode: mode ?? "single",
    setValue: (next) => {
      setOwnValue(next);
      // SAFETY: `mode` decides the shape of the value, here and in its type.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above.
      onValueChange?.(next as CalendarValues[TMode]);
    },
    calendar,
    closeOnSelect,
    locale,
    text,
    value,
  };

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- the value lives here, so a render here is a change for every part.
    <DatePickerContext.Provider value={context}>
      <Drawer {...props} />
    </DatePickerContext.Provider>
  );
};

interface DatePickerTriggerProps extends Omit<
  Styled<DrawerTriggerProps>,
  "children" | "disabled"
> {
  /** Shows while there is no value. */
  placeholder?: string | undefined;
}

/** The field. It shows the value, and a press opens the calendar. */
const DatePickerTrigger = ({
  className,
  placeholder = "Pick a date",
  ...props
}: DatePickerTriggerProps) => {
  const { disabled, text } = useDatePicker("DatePickerTrigger");
  const field = useFieldControl();

  return (
    <DrawerTrigger
      {...field.props}
      accessibilityValue={text === null ? undefined : { text }}
      data-invalid={field.state.invalid}
      disabled={disabled}
      hitSlop={hitSlopFor(32)}
      role="combobox"
      {...props}
      {...scoped(
        cn(
          "control-size w-full flex-row items-center gap-related rounded-lg surface-field data-disabled:opacity-50",
          useJoinedClassName(),
          className
        ),
        <>
          <Text
            className={cn(
              "shrink grow text-field",
              text === null ? "text-muted-foreground" : "text-foreground"
            )}
            numberOfLines={1}
          >
            {text ?? placeholder}
          </Text>
          <Icon className="text-muted-foreground" name="calendar-01" />
        </>,
        buttonIconClassNames.default
      )}
    />
  );
};

/** The drawer around the calendar. Name it with a `DrawerTitle` or an `aria-label`. */
const DatePickerContent = ({ contexts = [], ...props }: DrawerPanelProps) => (
  <DrawerPanel {...props} contexts={[DatePickerContext, ...contexts]} />
);

type DatePickerCalendarProps = Omit<
  CalendarProps<DatePickerMode>,
  "calendar" | "defaultValue" | "locale" | "mode" | "onValueChange" | "value"
>;

/** The calendar, bound to the value. It opens at the month of the value. */
const DatePickerCalendar = (props: DatePickerCalendarProps) => {
  const { calendar, closeOnSelect, disabled, locale, mode, setValue, value } =
    useDatePicker("DatePickerCalendar");

  const { setOpen } = useDrawerPopup();

  return (
    <DrawerContent>
      <Calendar<DatePickerMode>
        {...props}
        calendar={calendar}
        disabled={disabled || props.disabled}
        locale={locale}
        mode={mode}
        onValueChange={(next, { event }) => {
          setValue(next);

          const isComplete =
            next instanceof Date || (next !== null && next.to !== undefined);

          if (closeOnSelect && isComplete) {
            setOpen(false, "item-press", event);
          }
        }}
        value={value}
      />
    </DrawerContent>
  );
};

export { DatePicker, DatePickerCalendar, DatePickerContent, DatePickerTrigger };

export type {
  DatePickerCalendarProps,
  DatePickerMode,
  DatePickerProps,
  DatePickerTriggerProps,
};
