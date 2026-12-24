import { clamp, decimals } from "@erbium/core/number";

/*
 * Number text. Hermes has no `formatToParts` on iOS, so a locale's marks are read off numbers it
 * formats.
 */

interface NumberMarks {
  decimal: string;
  /** The locale's digits, 0 to 9. */
  digits: readonly string[];
}

const invisible = /\p{Cf}/gu;
const minus = /[-−－‒–—﹣]/u;
const otherDigits = /[٠-٩۰-۹０-９]/gu;
const knownMarks = new Map<string, NumberMarks>();

const readMarks = (locale: Intl.LocalesArgument): NumberMarks => {
  const key = String(locale);
  const known = knownMarks.get(key);

  if (known !== undefined) {
    return known;
  }

  const plain = new Intl.NumberFormat(locale, { useGrouping: false });

  const digits = Array.from({ length: 10 }, (_, digit) =>
    plain.format(digit).replaceAll(invisible, "")
  );

  const decimal = plain
    .format(1.5)
    .replaceAll(invisible, "")
    .replaceAll(/\p{Nd}/gu, "");

  const marks = { decimal: decimal || ".", digits };
  knownMarks.set(key, marks);

  return marks;
};

/** Digits after the point that a format shows at most. */
const maxFractionDigits = (
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined
) =>
  new Intl.NumberFormat(locale, format).resolvedOptions()
    .maximumFractionDigits ?? 0;

/** Moves the decimal point without the noise of a multiplication. */
const shift = (value: number, places: number) => {
  const [mantissa = "0", exponent = "0"] = value.toString().split("e");

  return Number(`${mantissa}e${Number(exponent) + places}`);
};

const isPercent = (format: Intl.NumberFormatOptions | undefined) =>
  format?.style === "percent";

/** Where the fraction starts in digits and marks, or `-1`. */
const findPoint = (body: string, decimal: string) => {
  const marks = body.replaceAll(/\d/gu, "");
  const last = marks.at(-1);

  if (last === undefined) {
    return -1;
  }

  /*
   * A phone's number pad has the decimal mark of the phone's region, which may be the group mark
   * of this locale. So a lone mark is a decimal one, unless it stands where a group would.
   */
  if (marks.length === 1) {
    return last !== decimal && /^\d{1,3}\D\d{3}$/u.test(body)
      ? -1
      : body.indexOf(last);
  }

  // Of several marks only the last can be decimal, and not if it appears twice.
  return marks.indexOf(last) === marks.length - 1 ? body.lastIndexOf(last) : -1;
};

/**
 * Reads typed or pasted text, with or without the symbols of the format. `null` while there is no
 * number in it yet.
 */
const parseNumber = (
  text: string,
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined
): number | null => {
  const { decimal, digits } = readMarks(locale);

  const ascii = Array.from(text.replaceAll(invisible, ""), (character) => {
    const digit = digits.indexOf(character);

    return digit === -1 ? character : String(digit);
  })
    .join("")
    .replaceAll(otherDigits, (digit) =>
      // Each of these ranges starts on a multiple of 16.
      String((digit.codePointAt(0) ?? 0) % 16)
    );

  // The fraction may come first, as in `.5`, but not after a letter, as in `Rs.500`.
  const start = ascii.search(/(?<!\p{L})[.,٫]?\d/u);
  const first = start === -1 ? ascii.search(/\d/u) : start;

  if (first === -1) {
    return null;
  }

  const body = ascii.slice(first).replaceAll(/[^\d.,٫]/gu, "");
  const point = findPoint(body, decimal);
  const whole = point === -1 ? body : body.slice(0, point);
  const fraction = point === -1 ? "" : body.slice(point);

  const value = Number(
    `0${whole.replaceAll(/\D/gu, "")}.${fraction.replaceAll(/\D/gu, "")}0`
  );

  // The sign counts anywhere in front of the number: `-€5` and `€-5`.
  const signed =
    value !== 0 && minus.test(ascii.slice(0, first)) ? -value : value;

  return isPercent(format) ? shift(signed, -2) : signed;
};

/** The value as it shows at rest. */
const formatNumber = (
  value: number | null,
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined
) =>
  value === null ? "" : new Intl.NumberFormat(locale, format).format(value);

/** The value as it is edited: only digits, a sign and a decimal mark. */
const editNumber = (
  value: number | null,
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined
) => {
  if (value === null) {
    return "";
  }

  const { decimal, digits } = readMarks(locale);
  const shown = isPercent(format) ? shift(value, 2) : value;
  const text = String(shown);

  // A very small number would show an exponent.
  return (
    text.includes("e-") ? shown.toFixed(Math.min(decimals(shown), 100)) : text
  )
    .replace(".", decimal)
    .replaceAll(/\d/gu, (digit) => digits[Number(digit)] ?? digit);
};

/** Rounds to a number of decimal places. */
const roundTo = (value: number, places: number) =>
  Number(value.toFixed(Math.min(places, 100)));

interface StepOptions {
  direction: -1 | 1;
  max: number;
  min: number;
  /** Lands on multiples of the step, counted from the minimum. */
  snap: boolean;
  step: number;
}

/** The next value up or down. An empty field starts at 0, or as near to it as the range allows. */
const stepNumber = (
  value: number | null,
  { direction, max, min, snap, step }: StepOptions
) => {
  if (value === null) {
    return clamp(0, min, max);
  }

  if (!snap) {
    return clamp(
      roundTo(
        value + direction * step,
        Math.max(decimals(value), decimals(step))
      ),
      min,
      max
    );
  }

  const origin = Number.isFinite(min) ? min : 0;
  const position = (value - origin) / step;
  // Dividing fractions may land a hair beside a multiple that the value is on.
  const noise = 1e-9;

  const target =
    direction === 1
      ? Math.floor(position + noise) + 1
      : Math.ceil(position - noise) - 1;

  return clamp(
    roundTo(origin + target * step, Math.max(decimals(origin), decimals(step))),
    min,
    max
  );
};

export {
  editNumber,
  formatNumber,
  maxFractionDigits,
  parseNumber,
  roundTo,
  stepNumber,
};
