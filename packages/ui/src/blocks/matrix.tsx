import { useId } from "react";
import type { ComponentProps, CSSProperties, ReactElement } from "react";

import { skeletonIgnore } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

/**
 * How a dot moves when its turn comes. Each one is a `matrix-*` keyframe rule in `matrix.css`.
 * A dashed name, such as `--my-bounce`, runs your own `@keyframes --my-bounce`.
 */
type MatrixEffect =
  | "bloom"
  | "bob"
  | "breathe"
  | "comet"
  | "crescent"
  | "drop"
  | "fade"
  | "gather"
  | "knock"
  | "lap"
  | "pass"
  | "scatter"
  | "stack"
  | "stutter"
  | "swell"
  | "trail"
  | `--${string}`;

/** A motion as plain data, so it can be shared, changed and sent from a server component. */
interface MatrixMotion {
  /** How a dot moves when its turn comes. */
  effect: MatrixEffect;
  /** The length of one cycle, in milliseconds. */
  duration: number;
  /**
   * The grid at rest, five rows of five: `x` is lit, `.` is dim, and `o` is a steady dot that
   * only breathes while the others move. Shown when stopped and with reduced motion.
   */
  dots: readonly string[];
  /** Each dot's turn, row by row, from 0. Dots with the same number move together. */
  order?: readonly (readonly number[])[];
  /**
   * How many turns one cycle has. By default one more than the last turn, which loops without a
   * gap. More turns leave a rest at the end.
   */
  turns?: number;
}

/** Whether the motion repeats, plays one cycle and rests, or only rests. */
type MatrixPlayback = "loop" | "once" | "stopped";

const SIZE = 5;

const CENTER = 2;

const AXIS = [0, 1, 2, 3, 4] as const;

const order = (turnOf: (row: number, column: number) => number) =>
  AXIS.map((row) => AXIS.map((column) => turnOf(row, column)));

/** How far out a dot sits: 0 at the center, 2 on the edge. */
const ring = (row: number, column: number) =>
  Math.max(Math.abs(row - CENTER), Math.abs(column - CENTER));

/** How far out a dot sits in a straight line, for round fronts. */
const distance = (row: number, column: number) =>
  Math.hypot(row - CENTER, column - CENTER);

/** Where a dot sits clockwise around the center, from 0 up to 1, starting at the top. */
const angle = (row: number, column: number) =>
  (Math.atan2(column - CENTER, CENTER - row) / (2 * Math.PI) + 1) % 1;

const matrixMotions = {
  // Rings light from the center out, and the whole grid rests lit before it clears.
  bloom: {
    dots: ["xxxxx", "xxxxx", "xxxxx", "xxxxx", "xxxxx"],
    duration: 2400,
    effect: "bloom",
    order: order(ring),
    turns: 16,
  },
  // A shell breathes around a steady heart.
  breathe: {
    dots: [".....", ".xxx.", ".xox.", ".xxx.", "....."],
    duration: 3200,
    effect: "breathe",
  },
  // A round front swells from the center to the corners.
  bubble: {
    dots: [".....", ".....", "..x..", ".....", "....."],
    duration: 1600,
    effect: "swell",
    order: order(distance),
    turns: distance(0, 0) / 0.45,
  },
  // Columns run past each other, up and down by turns.
  columns: {
    dots: ["x...x", "x.x.x", "x.x.x", "x.x.x", "..x.."],
    duration: 1000,
    effect: "comet",
    order: order((row, column) => (column % 2 === 0 ? SIZE - 1 - row : row)),
  },
  // A lit side turns slowly around a steady center, like a moon.
  crescent: {
    dots: [".xx..", "xx...", "x.o..", "xx...", ".xx.."],
    duration: 3200,
    effect: "crescent",
    order: order(angle),
    turns: 1,
  },
  // Rows drop into a stack, which flashes before it clears.
  drop: {
    dots: [".....", ".....", "xxxxx", ".....", "xxxxx"],
    duration: 2400,
    effect: "drop",
    order: order((row) => SIZE - 1 - row),
    turns: 12,
  },
  // An arrowhead of light falls.
  fall: {
    dots: [".....", ".....", "x...x", ".x.x.", "..x.."],
    duration: 1300,
    effect: "pass",
    order: order((row, column) => row + Math.abs(column - CENTER)),
  },
  // Dots fill row after row, the way text is read.
  fill: {
    dots: ["xxxxx", "xxxxx", ".....", ".....", "....."],
    duration: 1200,
    effect: "fade",
    order: order((row, column) => row * SIZE + column),
  },
  // Two heads run a figure eight and cross at the center.
  infinity: {
    dots: [".....", ".x.x.", "x.x.x", ".x.x.", "....."],
    duration: 1000,
    effect: "comet",
    order: [
      [2, 2, 2, 2, 2],
      [2, 1, 2, 1, 2],
      [2, 2, 0, 2, 2],
      [2, 3, 2, 3, 2],
      [2, 2, 2, 2, 2],
    ],
  },
  // Two knocks ripple out from the center, then a rest.
  knock: {
    dots: [".....", ".x.x.", ".x.x.", ".x.x.", "....."],
    duration: 1600,
    effect: "knock",
    order: order(ring),
    turns: 12,
  },
  // Two wings trade the beat.
  metronome: {
    dots: ["x...x", "xx.xx", "xxxxx", "xx.xx", "x...x"],
    duration: 1200,
    effect: "pass",
    order: order((_row, column) => Math.sign(column - CENTER) + 1),
    turns: 4,
  },
  // One light runs round the edge in even steps, with a quiet center.
  orbit: {
    dots: ["xxxxx", "xooox", "xooox", "xooox", "xxxxx"],
    duration: 1600,
    effect: "lap",
    order: [
      [0, 1, 2, 3, 4],
      [15, 0, 0, 0, 5],
      [14, 0, 0, 0, 6],
      [13, 0, 0, 0, 7],
      [12, 11, 10, 9, 8],
    ],
  },
  // Four curved blades turn around the center.
  pinwheel: {
    dots: ["..x..", "..xxx", "xx.xx", "xxx..", "..x.."],
    duration: 1400,
    effect: "pass",
    order: order(
      (row, column) =>
        (angle(row, column) * 4 + distance(row, column) * 0.12) % 1
    ),
    turns: 1,
  },
  // A calm pulse swells from the center and settles back.
  pulse: {
    dots: ["xxxxx", "xxxxx", "xxxxx", "xxxxx", "xxxxx"],
    duration: 2400,
    effect: "pass",
    order: order(ring),
    turns: 8,
  },
  // An arm turns around a steady center.
  radar: {
    dots: ["....x", "...x.", "..o..", ".....", "....."],
    duration: 1800,
    effect: "comet",
    order: order(angle),
    turns: 1,
  },
  // An arrowhead of light rises.
  rise: {
    dots: ["..x..", ".x.x.", "x...x", ".....", "....."],
    duration: 1300,
    effect: "pass",
    order: order((row, column) => SIZE - 1 - row + Math.abs(column - CENTER)),
  },
  // A slightly warped line moves down and leaves an afterglow.
  scan: {
    dots: ["xxxxx", ".....", ".....", ".....", "....."],
    duration: 1500,
    effect: "comet",
    order: order((row, column) => row + Math.sin(column * 1.72) * 0.3 + 0.3),
    turns: SIZE + 0.6,
  },
  // Up one column and down the next.
  snake: {
    dots: ["x.x.x", "x.x.x", "x.x.x", "x.x.x", "x.x.x"],
    duration: 1400,
    effect: "trail",
    order: order(
      (row, column) => column * SIZE + (column % 2 === 0 ? SIZE - 1 - row : row)
    ),
  },
  // One head circles the whole grid.
  spin: {
    dots: ["xxxxx", "....x", "....x", "....x", "....."],
    duration: 1300,
    effect: "comet",
    order: order(angle),
    turns: 1,
  },
  // One dot after another along a spiral, from the corner to the center.
  spiral: {
    dots: ["x...x", ".....", "..x..", ".....", "x...x"],
    duration: 1600,
    effect: "trail",
    order: [
      [0, 1, 2, 3, 4],
      [15, 16, 17, 18, 5],
      [14, 23, 24, 19, 6],
      [13, 22, 21, 20, 7],
      [12, 11, 10, 9, 8],
    ],
  },
  // Four clusters leave a steady cross, then join it again.
  split: {
    dots: ["xxoxx", "xxoxx", "ooooo", "xxoxx", "xxoxx"],
    duration: 1800,
    effect: "scatter",
  },
  // The whole grid squeezes into its center and springs back.
  squeeze: {
    dots: [".....", ".xxx.", ".xxx.", ".xxx.", "....."],
    duration: 1600,
    effect: "gather",
  },
  // Column after column stacks up, holds and empties.
  stack: {
    dots: ["x....", "x.x..", "x.x..", "x.x.x", "x.x.x"],
    duration: 2000,
    effect: "stack",
    order: order((row, column) => column + SIZE - 1 - row),
    turns: 16,
  },
  // The two halves of a checkerboard stutter against each other.
  stutter: {
    dots: ["x.x.x", ".x.x.", "x.x.x", ".x.x.", "x.x.x"],
    duration: 2400,
    effect: "stutter",
  },
  // A surge runs against the reading direction.
  surge: {
    dots: ["..x..", ".x...", "xxxxx", ".x...", "..x.."],
    duration: 1200,
    effect: "comet",
    order: order((_row, column) => SIZE - 1 - column),
  },
  // Strokes run along one diagonal and the next.
  sweep: {
    dots: ["....x", "...x.", "..x..", ".x...", "x...."],
    duration: 1800,
    effect: "comet",
    order: order((row, column) => {
      const diagonal = row + column;

      return diagonal * 2 + (diagonal % 2 === 0 ? column : row) * 0.5;
    }),
    turns: 18.5,
  },
  // A diagonal veil crosses while the core pulses against it.
  veil: {
    dots: ["..x..", ".x...", "x.o..", "...x.", "..x.."],
    duration: 1600,
    effect: "pass",
    order: order((row, column) => row + column),
  },
  // The whole grid rolls like water.
  wave: {
    dots: [".....", ".x...", "x.x.x", "...x.", "....."],
    duration: 1400,
    effect: "bob",
    order: order((row, column) => column + row * 0.15),
    turns: 6,
  },
} satisfies Record<string, MatrixMotion>;

type MatrixMotionName = keyof typeof matrixMotions;

/* The dots sit on a 16 unit square, the size the matrix is drawn at. SVG places them exactly, so
 * the gaps stay even and the dots stay round at any size. */
const PITCH = 16 / SIZE;

const RADIUS = 1.2;

const GLOW_RADIUS = 2.6;

type DotKind = "dim" | "lit" | "steady";

const dotKinds = new Map<string | undefined, DotKind>([
  ["o", "steady"],
  ["x", "lit"],
]);

/** The custom properties `matrix.css` reads. */
type MatrixStyle = CSSProperties &
  Partial<
    Record<
      | "--matrix-cycle"
      | "--matrix-effect"
      | "--matrix-glow"
      | "--matrix-phase"
      | "--matrix-x"
      | "--matrix-y",
      number | string
    >
  >;

const drawDots = ({ dots, order: turnsOf, turns }: MatrixMotion) => {
  const cycle = turns ?? Math.max(0, ...(turnsOf ?? []).flat()) + 1;

  return AXIS.flatMap((row) =>
    AXIS.map((column) => {
      const kind = dotKinds.get(dots[row]?.[column]) ?? "dim";
      // Steady dots breathe as one.
      const turn = kind === "steady" ? 0 : (turnsOf?.[row]?.[column] ?? 0);
      const cx = Number(((column + 0.5) * PITCH).toFixed(1));
      const cy = Number(((row + 0.5) * PITCH).toFixed(1));

      const style: MatrixStyle = {
        "--matrix-phase": Number((turn / cycle).toFixed(4)),
        // The dot's place from the center, for effects that move it.
        "--matrix-x": column - CENTER,
        "--matrix-y": row - CENTER,
      };

      return (
        // oxlint-disable-next-line shadcn/no-inline-styles -- Each dot's place in the cycle is data for the stylesheet, not styling.
        <g
          key={`${String(row)}-${String(column)}`}
          data-dot={kind}
          style={style}
        >
          <circle cx={cx} cy={cy} r={GLOW_RADIUS} fill="var(--matrix-glow)" />
          <circle cx={cx} cy={cy} r={RADIUS} fill="currentColor" />
        </g>
      );
    })
  );
};

/* A motion's dots are the same elements in every matrix that shows it. React skips them when the
 * matrix renders again, so one inside a fast-updating parent costs a single element. */
const drawings = new WeakMap<MatrixMotion, ReactElement[]>();

const dotsOf = (motion: MatrixMotion) => {
  let drawing = drawings.get(motion);

  if (drawing === undefined) {
    drawing = drawDots(motion);
    drawings.set(motion, drawing);
  }

  return drawing;
};

type MatrixProps = Omit<ComponentProps<"svg">, "children"> & {
  /**
   * A built-in motion's name, or your own motion. Define your own outside render.
   * @default "wave"
   */
  motion?: MatrixMotionName | MatrixMotion;
  /**
   * `loop` repeats, `once` plays one cycle and rests on the motion's still drawing, and `stopped`
   * shows the drawing.
   * @default "loop"
   */
  playback?: MatrixPlayback;
};

const resolveMotion = (
  motion: MatrixMotionName | MatrixMotion
): { name?: MatrixMotionName; source: MatrixMotion } =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- The prop takes a name or a motion, and only the type tells them apart.
  typeof motion === "string"
    ? { name: motion, source: matrixMotions[motion] }
    : { source: motion };

/**
 * A grid of dots in motion. It takes the text color. It is 16px, or the size of the
 * icon slot it is in, unless a class sizes it. CSS alone animates it, on opacity and transform. It is decorative, and hidden from assistive
 * technology, until it has an `aria-label` or `aria-labelledby`.
 */
const Matrix = ({
  motion = "wave",
  playback = "loop",
  className,
  style,
  ...props
}: MatrixProps) => {
  const glow = `matrix-glow-${useId().replaceAll(/[^\w-]/gu, "")}`;
  const { name, source } = resolveMotion(motion);
  const { duration, effect } = source;

  const named =
    props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;

  const rootStyle: MatrixStyle = {
    "--matrix-cycle": `${String(duration)}ms`,
    "--matrix-effect": effect.startsWith("--") ? effect : `matrix-${effect}`,
    "--matrix-glow": `url(#${glow})`,
    ...style,
  };

  return (
    <svg
      // A new motion or playback starts from its beginning.
      key={`${name ?? effect}-${playback}`}
      data-slot="matrix"
      data-motion={name}
      data-effect={effect}
      data-playback={playback}
      {...skeletonIgnore}
      aria-hidden={named ? undefined : true}
      role={named ? "img" : undefined}
      // Attributes, not a class, so a slot that sizes its icon sizes the matrix too.
      width={16}
      height={16}
      viewBox="0 0 16 16"
      // The glow of an outer dot reaches past the grid.
      overflow="visible"
      className={cn("shrink-0 rtl:-scale-x-100", className)}
      // oxlint-disable-next-line shadcn/no-inline-styles -- The motion is data for the stylesheet, not styling.
      style={rootStyle}
      {...props}
    >
      <defs>
        <radialGradient id={glow}>
          <stop offset="0.35" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      {dotsOf(source)}
    </svg>
  );
};

export { Matrix, matrixMotions };

export type {
  MatrixEffect,
  MatrixMotion,
  MatrixMotionName,
  MatrixPlayback,
  MatrixProps,
};
