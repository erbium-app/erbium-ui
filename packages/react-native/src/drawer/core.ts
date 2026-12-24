/** A height the drawer rests at: a share of the screen up to 1, points above 1, or `"60%"`. */
type DrawerSnapPoint = number | string;

/** A height in the terms sheets take: points, a percentage, or the height of the content. */
type DrawerDetent = number | `${number}%` | "content";

const height = /^(?<size>\d+(?:\.\d+)?)(?<unit>%|px)?$/u;

const percent = (value: number): DrawerDetent => `${Number(value.toFixed(4))}%`;

/** Reads a snap point the way the web drawer does. */
const toDetent = (point: DrawerSnapPoint): DrawerDetent => {
  const { size, unit } = height.exec(String(point))?.groups ?? {};

  if (size === undefined) {
    throw new Error(
      `A drawer cannot rest at "${point}". Use a share from 0 to 1, points, or a percentage.`
    );
  }

  const value = Number(size);

  if (unit === "%") {
    return percent(value);
  }

  return value <= 1 && unit === undefined ? percent(value * 100) : value;
};

/** Every height of the drawer, closed first. Without snap points it is as tall as its content. */
const toDetents = (
  points: readonly DrawerSnapPoint[] | undefined
): DrawerDetent[] =>
  points === undefined || points.length === 0
    ? [0, "content"]
    : [0, ...points.map(toDetent)];

export { toDetents };

export type { DrawerDetent, DrawerSnapPoint };
