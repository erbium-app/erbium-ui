/* What a locale implies, where the engine may not know. Hermes has only part of `Intl`. */

/** Whether the engine has a part of `Intl`. Asked when it is used, so a polyfill may load late. */
const hasIntl = (name: "ListFormat" | "Locale" | "RelativeTimeFormat") =>
  name in Intl;

const languageOf = (locale: string) =>
  (locale.split(/[-_]/u)[0] ?? "").toLowerCase();

/** The calendar a locale uses. Hermes says `gregory` for Persian, where Node and browsers do not. */
const calendarOf = (locale: string) =>
  languageOf(locale) === "fa" && !locale.includes("-ca-")
    ? "persian"
    : new Intl.DateTimeFormat(locale).resolvedOptions().calendar;

/** Scripts written right to left. `Intl.Locale`'s text info is not in every browser. */
const rtlScripts = new Set(
  "Adlm Arab Hebr Mand Mend Nkoo Rohg Samr Syrc Thaa Yezi".split(" ")
);

/** Languages whose usual script is one of them, for an engine without `Intl.Locale`. */
const rtlLanguages = new Set(
  "ar arc ckb dv fa he ks lrc mzn nqo pnb ps sd syr ug ur yi".split(" ")
);

const scriptOf = (locale: string) =>
  hasIntl("Locale")
    ? new Intl.Locale(locale).maximize().script
    : locale.split(/[-_]/u).find((part) => /^[A-Za-z]{4}$/u.test(part));

/** Whether a locale is written right to left. */
const isRtlLocale = (locale: string) => {
  const script = scriptOf(locale);

  return script === undefined
    ? rtlLanguages.has(languageOf(locale))
    : rtlScripts.has(script);
};

export { calendarOf, hasIntl, isRtlLocale, languageOf };
