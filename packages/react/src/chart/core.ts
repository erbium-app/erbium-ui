export type ChartValue = string | number | Date;

export type ChartFormat = (value: number) => string;

export interface ChartSeries<K extends string = string> {
  key: K;
  label?: string;
  color?: string;
}

export type ChartFieldOf<T, V> = {
  [K in keyof T]-?: T[K] extends V ? K : never;
}[keyof T] &
  string;

export const chartNumberFormat = (
  options?: Intl.NumberFormatOptions,
  locale?: string
): ChartFormat => {
  const formatter = new Intl.NumberFormat(locale, options);

  return (value) => formatter.format(value);
};

export const formatChartIndex = (value: ChartValue, locale?: string) =>
  value instanceof Date
    ? value.toLocaleDateString(locale, { timeZone: "UTC" })
    : String(value);

export const resolveChartSeries = <K extends string>(
  series: readonly ChartSeries<K>[]
) =>
  series.map(({ key, label, color }, i) => ({
    key,
    label: label ?? key,
    color: color ?? `var(--chart-${(i % 6) + 1}, currentColor)`,
  }));

export type ResolvedChartSeries<K extends string = string> = Required<
  ChartSeries<K>
>;

/** Bklit's continuous axes use Date. Keep category labels separate from these positions. */
export const chartPosition = (value: ChartValue, position: number) => {
  if (value instanceof Date) {
    return value;
  }

  return new Date(
    Number.isFinite(value)
      ? Number(value) * 1000
      : Date.UTC(2000, 0, position + 1)
  );
};
