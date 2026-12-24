type OTPValidationType = "alpha" | "alphanumeric" | "none" | "numeric";

const rejected = {
  alpha: /[^a-zA-Z]/gu,
  alphanumeric: /[^a-zA-Z0-9]/gu,
  none: /\s/gu,
  numeric: /[^0-9]/gu,
} as const satisfies Record<OTPValidationType, RegExp>;

interface NormalizeOptions {
  length: number;
  normalizeValue: ((value: string) => string) | undefined;
  validationType: OTPValidationType;
}

interface NormalizedOTP {
  /** Whether characters other than spaces were dropped. */
  rejected: boolean;
  value: string;
}

/** A keyboard for another script types its own digits, which mean the same code. */
const toAsciiDigits = (text: string) =>
  text.replaceAll(/[٠-٩۰-۹０-９]/gu, (digit) =>
    // Each of these ranges starts on a multiple of 16.
    String((digit.codePointAt(0) ?? 0) % 16)
  );

/** The characters of a text. By code point, so none is cut in half. */
const charactersOf = (text: string): readonly string[] =>
  text.match(/./gsu) ?? [];

/** The characters of a typed, pasted or filled-in code that count, up to its length. */
const normalizeOTP = (
  text: string,
  { length, normalizeValue, validationType }: NormalizeOptions
): NormalizedOTP => {
  const typed = text.replaceAll(/\s/gu, "");

  const filter = (value: string) =>
    (validationType === "none" ? value : toAsciiDigits(value)).replaceAll(
      rejected[validationType],
      ""
    );

  const filtered = filter(typed);

  const normalized =
    normalizeValue === undefined ? filtered : filter(normalizeValue(filtered));

  const characters = charactersOf(normalized);

  return {
    rejected:
      charactersOf(typed).length > characters.length ||
      characters.length > length,
    value: characters.slice(0, length).join(""),
  };
};

export { charactersOf, normalizeOTP };

export type { OTPValidationType };
