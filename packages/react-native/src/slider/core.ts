/*
 * Slider arithmetic. The rounding to a step's own precision and the choice of the nearest thumb
 * come from HeroUI Native's slider (Apache-2.0, see NOTICE.md). Changed: rewritten as pure
 * functions over a list of values, with a minimum distance between thumbs.
 */

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

const decimals = (value: number) => {
  const [mantissa = "", exponent] = value.toString().split("e-");
  const places = mantissa.split(".")[1]?.length ?? 0;

  return places + Number(exponent ?? 0);
};

/** The nearest step from `min`, without the noise of adding fractions. The maximum always counts. */
const snapToStep = (value: number, min: number, max: number, step: number) => {
  if (value >= max) {
    return max;
  }

  const snapped = min + Math.round((value - min) / step) * step;
  const places = Math.max(decimals(step), decimals(min));

  return clamp(Number(snapped.toFixed(places)), min, max);
};

/** How far along a value is, from 0 to 1. */
const toFraction = (value: number, min: number, max: number) =>
  max === min ? 0 : clamp((value - min) / (max - min), 0, 1);

/** The thumb a press moves. Of thumbs in the same place, the one that can go towards the press. */
const nearestThumb = (values: readonly number[], target: number) => {
  let nearest = 0;

  for (const [index, value] of values.entries()) {
    const distance = Math.abs(value - target);
    const best = Math.abs((values[nearest] ?? 0) - target);

    if (distance < best || (distance === best && target > value)) {
      nearest = index;
    }
  }

  return nearest;
};

/** The values with one changed, kept between its neighbours. */
const moveThumb = (
  values: readonly number[],
  index: number,
  target: number,
  {
    gap,
    max,
    min,
    step,
  }: { gap: number; max: number; min: number; step: number }
): number[] => {
  const previous = values[index - 1];
  const next = values[index + 1];
  const low = previous === undefined ? min : previous + gap;
  const high = next === undefined ? max : next - gap;

  const moved = clamp(
    snapToStep(target, min, max, step),
    low,
    Math.max(low, high)
  );

  return values.map((value, position) => (position === index ? moved : value));
};

export { clamp, decimals, moveThumb, nearestThumb, snapToStep, toFraction };
