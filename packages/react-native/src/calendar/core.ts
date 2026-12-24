/*
 * Months, weeks and selections, without React. A day is a local date at midnight, as in the web's
 * calendar. The calendar system comes from `Intl`, which knows the Persian and other calendars,
 * so nothing here assumes that a month starts on the first of a Gregorian one.
 */

/** A week starts on one of these, Sunday first. */
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** The two ends of a range. While it is being picked it has no `to`. */
interface DateRange {
  from: Date;
  to?: Date | undefined;
}

interface CalendarSystem {
  /** The name of the calendar, such as `gregory` or `persian`. */
  calendar: string;
  /** The day of the month as a number. */
  dayOf: (date: Date) => number;
  /** The day of the month in the locale's digits. */
  formatDay: (date: Date) => string;
  /** The whole date, for screen readers. */
  formatLabel: (date: Date) => string;
  /** The month and the year. */
  formatMonth: (date: Date) => string;
  /** The month alone. */
  formatMonthName: (date: Date) => string;
  /** The weekday, in full or as short as the locale allows. */
  formatWeekday: (date: Date, width: "long" | "narrow") => string;
  formatYear: (date: Date) => string;
  /** The number of the month in its year, from 1. */
  monthOf: (date: Date) => number;
  weekStartsOn: Weekday;
}

const daysInWeek = 7;

const addDays = (date: Date, count: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);

const startOfDay = (date: Date) => addDays(date, 0);

const isSameDay = (left: Date, right: Date) =>
  startOfDay(left).getTime() === startOfDay(right).getTime();

/* `Intl.Locale` has no week information in Hermes. Everywhere else a week starts on Monday. */
const saturdayRegions = new Set(
  "AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" ")
);

const sundayRegions = new Set(
  "AU BD BR BT CA CO DO ET GT HK HN ID IL IN JM JP KE KH KR LA MM MO MX MZ NI NP PA PE PH PK PR PY SA SG SV TH TT TW US VE YE ZA ZW".split(
    " "
  )
);

/** The region of a language written without one. */
const usualRegions = new Map([
  ["ar", "EG"],
  ["en", "US"],
  ["fa", "IR"],
  ["he", "IL"],
  ["hi", "IN"],
  ["ja", "JP"],
  ["ko", "KR"],
  ["th", "TH"],
]);

/** The first day of the week where the locale is used. */
const weekStartOf = (locale: string): Weekday => {
  const [language = "", ...rest] = locale.split(/[-_]/u);
  const written = rest.find((part) => /^[A-Z]{2}$/u.test(part));
  const region = written ?? usualRegions.get(language) ?? "";

  if (saturdayRegions.has(region)) {
    return 6;
  }

  return sundayRegions.has(region) ? 0 : 1;
};

/** The calendar a locale uses. Hermes says `gregory` for Persian, where Node and browsers do not. */
const calendarOf = (locale: string) =>
  /^fa\b(?!.*-ca-)/u.test(locale)
    ? "persian"
    : new Intl.DateTimeFormat(locale).resolvedOptions().calendar;

interface CalendarSystemOptions {
  /** The calendar, such as `persian`. By default the one the locale uses. */
  calendar?: string | undefined;
  /** By default the device's. */
  locale?: string | undefined;
  weekStartsOn?: Weekday | undefined;
}

/** Reads and writes dates in a locale's calendar. */
const createCalendarSystem = ({
  calendar: calendarOption,
  locale: localeOption,
  weekStartsOn,
}: CalendarSystemOptions = {}): CalendarSystem => {
  const locale =
    localeOption ?? new Intl.DateTimeFormat().resolvedOptions().locale;

  const calendar = calendarOption ?? calendarOf(locale);

  const formatterOf = (
    options: Intl.DateTimeFormatOptions,
    language = locale
  ) => {
    const formatter = new Intl.DateTimeFormat(language, {
      ...options,
      calendar,
    });

    return (date: Date) => formatter.format(date);
  };

  const day = formatterOf({ day: "numeric" }, "en-u-nu-latn");
  const month = formatterOf({ month: "numeric" }, "en-u-nu-latn");
  const monthName = formatterOf({ month: "long" });
  const year = formatterOf({ year: "numeric" });
  const longWeekday = formatterOf({ weekday: "long" });
  const narrowWeekday = formatterOf({ weekday: "narrow" });

  return {
    dayOf: (date) => Number(day(date)),
    formatDay: formatterOf({ day: "numeric" }),
    formatLabel: formatterOf({ dateStyle: "full" }),
    // The locale data puts the Persian year first, which nobody writes.
    formatMonth:
      calendar === "persian"
        ? (date) => `${monthName(date)} ${year(date)}`
        : formatterOf({ month: "long", year: "numeric" }),
    formatMonthName: monthName,
    formatWeekday: (date, width) =>
      width === "long" ? longWeekday(date) : narrowWeekday(date),
    formatYear: year,
    monthOf: (date) => Number(month(date)),
    weekStartsOn: weekStartsOn ?? weekStartOf(locale),
    calendar,
  };
};

const startOfMonth = (system: CalendarSystem, date: Date) =>
  addDays(date, 1 - system.dayOf(date));

/** The first day of the month so many months away. */
const addMonths = (system: CalendarSystem, date: Date, count: number) => {
  let first = startOfMonth(system, date);

  for (let step = 0; step < Math.abs(count); step += 1) {
    // No month is longer than 31 days, nor shorter than one.
    first = startOfMonth(system, addDays(first, count > 0 ? 31 : -1));
  }

  return first;
};

/** The first day of every month of the date's year. */
const monthsOfYear = (system: CalendarSystem, date: Date) => {
  let month = addMonths(system, date, 1 - system.monthOf(date));
  const months = [month];

  for (;;) {
    month = addMonths(system, month, 1);

    if (system.monthOf(month) === 1) {
      return months;
    }

    months.push(month);
  }
};

const daysInSolarYear = 365.2425;
const daysInLunarYear = 354.367;

/** The same month in the year so many years away. */
const addYears = (system: CalendarSystem, date: Date, count: number) => {
  const year = system.calendar.startsWith("islamic")
    ? daysInLunarYear
    : daysInSolarYear;

  const first = startOfMonth(system, date);
  const wanted = system.monthOf(first);

  // From the middle of the month, the few days an average year is off never leave it.
  let month = startOfMonth(
    system,
    addDays(first, 14 + Math.round(count * year))
  );

  // A calendar with leap months can still land beside it.
  for (
    let tries = 0;
    tries < 2 && system.monthOf(month) !== wanted;
    tries += 1
  ) {
    month = addMonths(system, month, system.monthOf(month) < wanted ? 1 : -1);
  }

  return month;
};

/** The weeks that show a month, with days of its neighbours at both ends. */
const weeksOf = (system: CalendarSystem, date: Date): Date[][] => {
  const first = startOfMonth(system, date);
  const next = addMonths(system, first, 1);
  const lead = (first.getDay() - system.weekStartsOn + daysInWeek) % daysInWeek;

  const weeks: Date[][] = [];

  for (
    let start = addDays(first, -lead);
    start < next;
    start = addDays(start, daysInWeek)
  ) {
    weeks.push(
      Array.from({ length: daysInWeek }, (_, offset) => addDays(start, offset))
    );
  }

  return weeks;
};

/** The range after a day is picked: the first pick starts one, the second ends it. */
const pickRange = (range: DateRange | null, day: Date): DateRange => {
  if (range === null || range.to !== undefined) {
    return { from: day };
  }

  return day < range.from
    ? { from: day, to: range.from }
    : { from: range.from, to: day };
};

type RangePosition = "end" | "middle" | "single" | "start";

/** Where a day stands in a range, or `null` outside of it. */
const positionIn = (range: DateRange, day: Date): RangePosition | null => {
  const isStart = isSameDay(day, range.from);

  if (range.to === undefined || isSameDay(range.from, range.to)) {
    return isStart ? "single" : null;
  }

  if (isStart) {
    return "start";
  }

  if (isSameDay(day, range.to)) {
    return "end";
  }

  return day > range.from && day < range.to ? "middle" : null;
};

export {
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
  weekStartOf,
};

export type {
  CalendarSystem,
  CalendarSystemOptions,
  DateRange,
  RangePosition,
  Weekday,
};
