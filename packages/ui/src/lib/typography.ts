type ChartTextRole = "metadata" | "control";

/** A CSS length in pixels, or `NaN` for a unit other than `rem` and `px`. */
const toPixels = (size: string, rootSize: number) => {
  // oxlint-disable-next-line unicorn/prefer-number-coercion -- reads the number before the unit, which `Number` rejects.
  const value = Number.parseFloat(size);

  if (size.endsWith("rem")) {
    return value * rootSize;
  }

  return size.endsWith("px") ? value : Number.NaN;
};

// Chart legends require pixel numbers, not CSS lengths. Read the same tokens
// used by HTML; defaults also make definitions safe to construct during SSR.
export const chartTextRole = (role: ChartTextRole) => {
  const fallback =
    role === "metadata"
      ? { fontSize: 12, fontWeight: 400 }
      : { fontSize: 14, fontWeight: 500 };

  if (typeof document === "undefined") {
    return fallback;
  }

  const styles = getComputedStyle(document.documentElement);
  const scaleRole = role === "metadata" ? "control-sm" : "control";
  const size = styles.getPropertyValue(`--text-${scaleRole}`).trim();

  const weight =
    role === "metadata"
      ? 400
      : // oxlint-disable-next-line unicorn/prefer-number-coercion -- a missing token must read as `NaN`; `Number("")` is 0.
        Number.parseFloat(
          styles.getPropertyValue("--text-control--font-weight")
        );

  // oxlint-disable-next-line unicorn/prefer-number-coercion -- the font size carries a `px` unit.
  const rootSize = Number.parseFloat(styles.fontSize);
  const pixels = toPixels(size, rootSize);

  return {
    fontSize: Number.isFinite(pixels) ? pixels : fallback.fontSize,
    fontWeight: Number.isFinite(weight) ? weight : fallback.fontWeight,
  };
};
