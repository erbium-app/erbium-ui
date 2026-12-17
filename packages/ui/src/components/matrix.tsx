import { useId } from "react";
import type { ComponentProps, CSSProperties } from "react";

import { skeletonIgnore } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

/**
 * A `TraceLine` status, which is a TanStack AI tool call's `state` or `streaming` for thinking, or
 * `submitted` while the model has not answered yet.
 */
type MatrixStatus =
  | "submitted"
  | "streaming"
  | "awaiting-input"
  | "input-streaming"
  | "input-complete"
  | "approval-requested"
  | "approval-responded"
  | "complete"
  | "error";

/** The kind of work behind a status: what a coding agent or an agentic app is busy with. */
type MatrixActivity =
  | "read"
  | "search"
  | "edit"
  | "command"
  | "web"
  | "subagent"
  | "plan"
  | "compact"
  | "image"
  | "connect";

interface Motion {
  /** Where in the cycle a dot lights, from 0 up to 1. Without it, every dot lights at once. */
  phase?: (row: number, column: number) => number;
  /** Dots that stay calm while the rest move around them. */
  core?: (row: number, column: number) => boolean;
  /** The dots that stay lit without motion, row by row, so each status keeps its own drawing. */
  drawing: readonly string[];
}

const SIZE = 5;

// How far out a dot sits: 0 at the center, 2 on the edge.
const ring = (row: number, column: number) =>
  Math.max(Math.abs(row - 2), Math.abs(column - 2));

// Where a dot sits clockwise around the center, from 0 to 1, starting at the top.
const turn = (row: number, column: number) =>
  (Math.atan2(column - 2, 2 - row) / (2 * Math.PI) + 1) % 1;

// The two loops of a figure eight that cross at the center. Each takes four steps.
const EIGHT = new Map([
  [12, 0],
  [8, 1],
  [14, 2],
  [18, 3],
  [6, 1],
  [10, 2],
  [16, 3],
]);

// The dots sit on a 16 unit square, the size the matrix is drawn at. SVG places them exactly,
// so the gaps stay even and the dots stay round at any size.
const PITCH = 16 / SIZE;

const RADIUS = 1.2;

const GLOW_RADIUS = 2.6;

// The order of the dots along a spiral from the top corner to the center.
const SPIRAL = [
  0, 1, 2, 3, 4, 9, 14, 19, 24, 23, 22, 21, 20, 15, 10, 5, 6, 7, 8, 13, 18, 17,
  16, 11, 12,
];

const SPIRAL_STEP = new Map(SPIRAL.map((dot, step) => [dot, step]));

const running: Motion = {
  // Up one column and down the next.
  phase: (row, column) =>
    (column * SIZE + (column % 2 === 0 ? SIZE - 1 - row : row)) / SIZE ** 2,
  drawing: ["x.x.x", "x.x.x", "x.x.x", "x.x.x", "x.x.x"],
};

const MOTIONS: Record<MatrixStatus, Motion> = {
  "approval-requested": {
    // Two knocks that travel out from the center.
    phase: (row, column) =>
      Math.max(Math.abs(row - 2), Math.abs(column - 2)) / 12,
    drawing: [".....", ".x.x.", ".x.x.", ".x.x.", "....."],
  },
  "approval-responded": running,
  "awaiting-input": {
    // A round front, so it swells like a bubble from the center to the corners.
    phase: (row, column) =>
      (Math.hypot(row - 2, column - 2) / Math.hypot(2, 2)) * 0.45,
    drawing: [".....", ".....", "..x..", ".....", "....."],
  },
  complete: {
    // Rings fill from the center out, and the whole grid rests lit.
    phase: (row, column) =>
      Math.max(Math.abs(row - 2), Math.abs(column - 2)) / 4,
    drawing: ["xxxxx", "xxxxx", "xxxxx", "xxxxx", "xxxxx"],
  },
  error: {
    // The two halves of a checkerboard stutter against each other.
    drawing: ["x.x.x", ".x.x.", "x.x.x", ".x.x.", "x.x.x"],
  },
  "input-complete": running,
  "input-streaming": {
    phase: (row, column) => (row * SIZE + column) / SIZE ** 2,
    drawing: ["xxxxx", "xxxxx", ".....", ".....", "....."],
  },
  streaming: {
    phase: (row, column) =>
      (SPIRAL_STEP.get(row * SIZE + column) ?? 0) / SIZE ** 2,
    drawing: ["x...x", ".....", "..x..", ".....", "x...x"],
  },
  submitted: {
    // The whole grid rolls like water, column after column.
    phase: (row, column) => column / 6 + row / 40,
    drawing: [".....", ".x...", "x.x.x", "...x.", "....."],
  },
};

/** Where data stands between the client and the server. */
type MatrixSync =
  | "idle"
  | "loading"
  | "ready"
  | "receiving"
  | "persisting"
  | "queued"
  | "offline"
  | "retrying"
  | "reloading"
  | "rolled-back"
  | "error";

const SYNCS: Record<MatrixSync, Motion> = {
  error: MOTIONS.error,
  idle: {
    // A dim heart inside a shell that breathes as one.
    core: (row, column) => ring(row, column) === 0,
    drawing: [".....", ".xxx.", ".x.x.", ".xxx.", "....."],
  },
  loading: {
    // A comet circles the grid.
    phase: (row, column) => turn(row, column),
    drawing: ["xxxxx", "....x", "....x", "....x", "....."],
  },
  offline: {
    // A crescent turns slowly, like a moon.
    core: (row, column) => ring(row, column) === 0,
    phase: (row, column) => turn(row, column),
    drawing: [".xx..", "xx...", "x....", "xx...", ".xx.."],
  },
  persisting: {
    // An arrowhead of light rises.
    phase: (row, column) => (SIZE - 1 - row + Math.abs(column - 2)) / 7,
    drawing: ["..x..", ".x.x.", "x...x", ".....", "....."],
  },
  queued: {
    // Rows drop into a stack, which flashes before it clears.
    phase: (row) => (SIZE - 1 - row) / 12,
    drawing: [".....", ".....", "xxxxx", ".....", "xxxxx"],
  },
  ready: {
    // A calm pulse swells from the center and settles back.
    phase: (row, column) => ring(row, column) / 8,
    drawing: ["xxxxx", "xxxxx", "xxxxx", "xxxxx", "xxxxx"],
  },
  receiving: {
    // An arrowhead of light falls.
    phase: (row, column) => (row + Math.abs(column - 2)) / 7,
    drawing: [".....", ".....", "x...x", ".x.x.", "..x.."],
  },
  reloading: {
    // Four blades of a pinwheel.
    phase: (row, column) =>
      (turn(row, column) * 4 + Math.hypot(row - 2, column - 2) * 0.12) % 1,
    drawing: ["..x..", "..xxx", "xx.xx", "xxx..", "..x.."],
  },
  retrying: {
    // Two wings trade the beat, like a metronome.
    phase: (_row, column) => (Math.sign(column - 2) + 1) / 4,
    drawing: ["x...x", "xx.xx", "xxxxx", "xx.xx", "x...x"],
  },
  "rolled-back": {
    // A surge runs from right to left.
    phase: (_row, column) => (SIZE - 1 - column) / SIZE,
    drawing: ["..x..", ".x...", "xxxxx", ".x...", "..x.."],
  },
};

// The statuses during which the kind of work picks the motion.
const AT_WORK = new Set<MatrixStatus>([
  "streaming",
  "input-streaming",
  "input-complete",
  "approval-responded",
]);

const ACTIVITIES: Record<MatrixActivity, Motion> = {
  command: {
    // Columns run past each other, up and down by turns.
    phase: (row, column) => (column % 2 === 0 ? SIZE - 1 - row : row) / SIZE,
    drawing: ["x...x", "x.x.x", "x.x.x", "x.x.x", "..x.."],
  },
  compact: {
    // The whole grid squeezes into its center and springs back.
    drawing: [".....", ".xxx.", ".xxx.", ".xxx.", "....."],
  },
  connect: {
    // Two heads run a figure eight and cross at the center.
    phase: (row, column) => (EIGHT.get(row * SIZE + column) ?? 2) / 4,
    drawing: [".....", ".x.x.", "x.x.x", ".x.x.", "....."],
  },
  edit: {
    // A stroke runs along one diagonal and back along the next.
    phase: (row, column) => {
      const diagonal = row + column;
      const along = diagonal % 2 === 0 ? column : row;

      return (diagonal * 2 + along * 0.5) / 18;
    },
    drawing: ["....x", "...x.", "..x..", ".x...", "x...."],
  },
  image: {
    // A diagonal veil crosses while the core pulses against it.
    core: (row, column) => ring(row, column) === 0,
    phase: (row, column) => (row + column) / 9,
    drawing: ["..x..", ".x...", "x.x..", "...x.", "..x.."],
  },
  plan: {
    // Column after column stacks up, holds and empties.
    phase: (row, column) => (column + SIZE - 1 - row) / 16,
    drawing: ["x....", "x.x..", "x.x..", "x.x.x", "x.x.x"],
  },
  read: {
    // A scan line moves down, slightly warped, and leaves an afterglow.
    phase: (row, column) =>
      (row + Math.sin(column * 1.72) * 0.3 + 0.3) / (SIZE + 0.6),
    drawing: ["xxxxx", ".....", ".....", ".....", "....."],
  },
  search: {
    // A radar arm turns around a steady center.
    core: (row, column) => ring(row, column) === 0,
    phase: (row, column) => turn(row, column),
    drawing: ["....x", "...x.", "..x..", ".....", "....."],
  },
  subagent: {
    // Four workers split off from the main agent's cross, then join it again.
    core: (row, column) => row === 2 || column === 2,
    drawing: ["xx.xx", "xx.xx", ".....", "xx.xx", "xx.xx"],
  },
  web: {
    // The outer ring turns one way and the inner ring the other.
    core: (row, column) => ring(row, column) === 0,
    phase: (row, column) =>
      ring(row, column) === 2 ? turn(row, column) : 1 - turn(row, column),
    drawing: ["xxxxx", "x...x", "x.x.x", "x...x", "xxxxx"],
  },
};

const DOTS = Array.from({ length: SIZE ** 2 }, (_, index) => ({
  column: index % SIZE,
  id: `dot-${String(index)}`,
  row: Math.floor(index / SIZE),
}));

const dotStyle = (
  phase: number,
  row: number,
  column: number
): CSSProperties &
  Record<"--matrix-phase" | "--matrix-x" | "--matrix-y", number> => ({
  "--matrix-phase": phase,
  // The dot's place from the center, for motions that move it.
  "--matrix-x": column - 2,
  "--matrix-y": row - 2,
});

type MatrixProps = Omit<ComponentProps<"svg">, "children"> & {
  /** Where the work stands. It picks the motion and the color. */
  status?: MatrixStatus;
  /** The kind of work. While the status is at work, it picks the motion instead. */
  activity?: MatrixActivity;
  /** Where the data stands. It takes the place of `status` and `activity`. */
  sync?: MatrixSync;
  /** Accessible name. Without it the matrix is decorative and hidden from assistive technology. */
  label?: string;
};

/**
 * A grid of dots whose motion says what an agent is doing. CSS alone animates it, on opacity and
 * transform, so it renders only when `status` changes.
 */
const Matrix = ({
  status = "submitted",
  activity,
  sync,
  label,
  className,
  ...props
}: MatrixProps) => {
  const kind = sync === undefined && AT_WORK.has(status) ? activity : undefined;
  let motion = kind === undefined ? MOTIONS[status] : ACTIVITIES[kind];

  if (sync !== undefined) {
    motion = SYNCS[sync];
  }

  const { core, phase, drawing } = motion;

  const glow = `matrix-glow-${useId().replaceAll(/[^\w-]/gu, "")}`;

  return (
    <svg
      data-slot="matrix"
      data-status={sync === undefined ? status : undefined}
      data-activity={kind}
      data-sync={sync}
      {...skeletonIgnore}
      aria-hidden={label === undefined ? true : undefined}
      aria-label={label}
      role={label === undefined ? undefined : "img"}
      viewBox="0 0 16 16"
      // The glow of an outer dot reaches past the grid.
      overflow="visible"
      className={cn(
        "size-4 shrink-0 data-[status=approval-requested]:text-warning data-[status=complete]:text-success data-[status=error]:text-error data-[sync=error]:text-error data-[sync=offline]:text-warning data-[sync=persisting]:text-info data-[sync=ready]:text-success data-[sync=receiving]:text-info data-[sync=reloading]:text-info data-[sync=retrying]:text-warning data-[sync=rolled-back]:text-error",
        className
      )}
      {...props}
    >
      <defs>
        <radialGradient id={glow}>
          <stop offset="0.35" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      {DOTS.map(({ column, id, row }) => {
        const center = {
          cx: (column + 0.5) * PITCH,
          cy: (row + 0.5) * PITCH,
        };

        return (
          <g
            key={id}
            data-core={core?.(row, column) === true ? "" : undefined}
            data-lit={drawing[row]?.[column] === "x" ? "" : undefined}
            // oxlint-disable-next-line shadcn/no-inline-styles -- Each dot's place in the cycle is data for the stylesheet, not styling.
            style={dotStyle(phase?.(row, column) ?? 0, row, column)}
          >
            <circle {...center} r={GLOW_RADIUS} fill={`url(#${glow})`} />
            <circle {...center} r={RADIUS} fill="currentColor" />
          </g>
        );
      })}
    </svg>
  );
};

export { Matrix };

export type { MatrixActivity, MatrixProps, MatrixStatus, MatrixSync };
