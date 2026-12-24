interface AccessibilityRange {
  max: number;
  min: number;
  now: number;
  text: string;
}

/**
 * A range for screen readers. Android takes whole numbers only and crashes on others, so a range
 * with fractions is told in percent; `text` carries the value as shown either way.
 */
const toAccessibilityRange = (
  now: number,
  min: number,
  max: number,
  text: string
): AccessibilityRange =>
  [now, min, max].every(Number.isInteger)
    ? { max, min, now, text }
    : {
        max: 100,
        min: 0,
        now: max === min ? 0 : Math.round(((now - min) / (max - min)) * 100),
        text,
      };

export { toAccessibilityRange };
