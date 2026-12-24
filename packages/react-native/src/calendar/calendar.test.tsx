import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import {
  addMonths,
  addYears,
  createCalendarSystem,
  monthsOfYear,
  pickRange,
  positionIn,
  weeksOf,
  weekStartOf,
} from "./core";
import { Calendar, useCalendarMonths } from "./index";
import type {
  CalendarMode,
  CalendarRootProps,
  CalendarSystem,
  CalendarValues,
  DateRange,
} from "./index";

const december = new Date(2026, 11, 10);
const english = createCalendarSystem({ locale: "en-GB" });
const persian = createCalendarSystem({ locale: "fa-IR" });

/** The year as a number: "1448 AH" is 1448. */
const yearOf = (system: CalendarSystem, date: Date) =>
  Number(/\d+/u.exec(system.formatYear(date))?.[0]);

describe("calendar math", () => {
  it("lays a month out in weeks that start where the locale starts them", () => {
    const weeks = weeksOf(english, december);

    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.[0]).toEqual(new Date(2026, 10, 30));
    expect(weeks.at(-1)?.at(-1)).toEqual(new Date(2027, 0, 3));
    expect(
      ["en-US", "fa", "de-DE", "pt-BR", "en-GB"].map((locale) =>
        weekStartOf(locale)
      )
    ).toEqual([0, 6, 1, 0, 1]);
  });

  it("follows the Persian calendar of a Persian locale", () => {
    // 1 Dey 1405 is 22 December 2026.
    const dey = addMonths(persian, new Date(2026, 11, 25), 0);

    expect(persian.calendar).toBe("persian");
    expect(
      createCalendarSystem({ locale: "fa-IR-u-ca-gregory" }).calendar
    ).toBe("gregory");
    expect(dey).toEqual(new Date(2026, 11, 22));
    expect(persian.formatMonth(dey)).toBe("دی ۱۴۰۵");
    expect(addMonths(persian, dey, 3)).toEqual(new Date(2027, 2, 21));
    expect(monthsOfYear(persian, dey)).toHaveLength(12);
    expect(monthsOfYear(persian, dey)[0]).toEqual(new Date(2026, 2, 21));
  });

  it("keeps the month over many years, in every calendar", () => {
    for (const calendar of ["gregory", "persian", "islamic-umalqura"]) {
      const system = createCalendarSystem({ calendar, locale: "en" });

      for (const count of [-90, -33, -4, -1, 1, 4, 33]) {
        const moved = addYears(system, december, count);

        expect(system.dayOf(moved)).toBe(1);
        expect(system.monthOf(moved)).toBe(system.monthOf(december));
        expect(yearOf(system, moved)).toBe(yearOf(system, december) + count);
      }
    }
  });

  it("starts a range, ends it, and turns one picked backwards around", () => {
    const [from, to] = [new Date(2026, 11, 5), new Date(2026, 11, 8)];
    const started = pickRange(null, to);

    expect(started).toEqual({ from: to });
    expect(pickRange(started, from)).toEqual({ from, to });
    expect(pickRange({ from, to }, to)).toEqual({ from: to });
    expect(
      [4, 5, 6, 8, 9].map((day) =>
        positionIn({ from, to }, new Date(2026, 11, day))
      )
    ).toEqual([null, "start", "middle", "end", null]);
  });
});

const Months = () => {
  const { getYears, months, setMonth } = useCalendarMonths();

  return (
    <Text
      onPress={() => {
        const march = months.find((option) => option.label === "March");

        if (march !== undefined) {
          setMonth(march.month);
        }
      }}
      testID="march"
    >
      {getYears()
        .map((year) => year.label)
        .join(" ")}
    </Text>
  );
};

const example = <TMode extends CalendarMode = "single">(
  props: Partial<CalendarRootProps<TMode>> = {}
) => (
  <Calendar.Root defaultMonth={december} locale="en-GB" {...props}>
    <Calendar.Previous testID="previous" />
    <Calendar.Caption testID="caption" />
    <Calendar.Next testID="next" />
    <Months />
    <Calendar.Weekdays>
      {(name, date) => <Text key={date.getDay()}>{name}</Text>}
    </Calendar.Weekdays>
    <Calendar.Weeks>
      {(days) =>
        days.map((date) => (
          <Calendar.Day date={date} key={date.getTime()}>
            <Calendar.DayText />
          </Calendar.Day>
        ))
      }
    </Calendar.Weeks>
  </Calendar.Root>
);

const day = (name: string) => screen.getByRole("button", { name });

describe("Calendar", () => {
  it("picks a day, named in full", async () => {
    const onValueChange = jest.fn<(value: Date | null) => void>();
    await render(example({ onValueChange }));
    await fireEvent.press(day("Friday, 25 December 2026"));

    expect(onValueChange.mock.calls[0]?.[0]).toEqual(new Date(2026, 11, 25));
    expect(day("Friday, 25 December 2026")).toBeSelected();
  });

  it("picks a range, and several days", async () => {
    const onRange = jest.fn<(value: CalendarValues["range"]) => void>();

    const view = await render(
      example({ mode: "range", onValueChange: onRange })
    );

    await fireEvent.press(day("Tuesday, 8 December 2026"));
    await fireEvent.press(day("Saturday, 5 December 2026"));

    expect(onRange.mock.lastCall?.[0]).toEqual({
      from: new Date(2026, 11, 5),
      to: new Date(2026, 11, 8),
    } satisfies DateRange);
    expect(day("Sunday, 6 December 2026")).toBeSelected();
    await view.unmount();

    const onDays = jest.fn<(value: readonly Date[]) => void>();
    await render(example({ mode: "multiple", onValueChange: onDays }));
    await fireEvent.press(day("Tuesday, 8 December 2026"));
    await fireEvent.press(day("Saturday, 5 December 2026"));
    await fireEvent.press(day("Tuesday, 8 December 2026"));

    expect(onDays.mock.lastCall?.[0]).toEqual([new Date(2026, 11, 5)]);
  });

  it("turns the months within its limits", async () => {
    await render(
      example({ endMonth: december, startMonth: new Date(2024, 5, 1) })
    );

    expect(screen.getByTestId("next")).toBeDisabled();
    expect(screen.getByTestId("march")).toHaveTextContent("2024 2025 2026");

    await fireEvent.press(screen.getByTestId("previous"));

    expect(screen.getByTestId("caption")).toHaveTextContent("November 2026");
    expect(screen.getByTestId("next")).toBeEnabled();

    await fireEvent.press(screen.getByTestId("march"));

    expect(screen.getByTestId("caption")).toHaveTextContent("March 2026");
  });

  it("does not pick a disabled day", async () => {
    const onValueChange = jest.fn<(value: Date | null) => void>();
    await render(
      example({ disabled: (date) => date.getDay() === 0, onValueChange })
    );
    await fireEvent.press(day("Sunday, 6 December 2026"));

    expect(onValueChange).not.toHaveBeenCalled();
  });
});
