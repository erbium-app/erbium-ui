import { cva } from "class-variance-authority";

/*
 * The layout steps share, whether they only show a sequence (`Steps`) or move through one
 * (`Stepper`). The marker sits at the start of its item, so the line and everything under the
 * title can be placed from `--steps-marker`, its size.
 *
 * `--steps-wait` is how long a step holds back before it shows as current: the time a line beside
 * it takes to arrive, or nothing while the lines are still. Each list resets it for nested steps.
 */

const stepsVariants = cva(
  "m-0 flex w-full min-w-0 list-none p-0 [--steps-marker:1.75rem] [--steps-wait:0s] [counter-reset:steps]",
  {
    variants: {
      orientation: {
        horizontal: "flex-row items-start gap-related",
        vertical: "flex-col",
      },
    },
  }
);

const stepsItemVariants = cva(
  [
    "relative m-0 flex min-w-0 [counter-increment:steps]",
    // A line arrives at the step after it when drawn, and back at its own when undrawn.
    "not-last:has-[>[data-drawing]]:[--steps-wait:var(--transition-duration-ui-slow)]",
    "[:has(>[data-drawing])+&]:[--steps-wait:var(--transition-duration-ui-slow)]",
  ],
  {
    variants: {
      orientation: {
        // Horizontal steps share the row; the line after each one takes the slack.
        horizontal: "flex-1 items-start gap-related last:flex-none",
        vertical: "pb-6 last:pb-0",
      },
    },
  }
);

/** Eases a part between statuses. It turns current as the line arrives, and lets go at once. */
const stepsStatusTransition =
  "transition-colors duration-ui-fast data-[status=current]:delay-(--steps-wait) motion-reduce:transition-none";

/** A step's title. The margin centres its first line on the marker beside it, at any type size. */
const stepsTitleClass = [
  "mt-[calc((var(--steps-marker)-1lh)/2)] text-control text-foreground data-[status=upcoming]:text-muted-foreground",
  stepsStatusTransition,
];

export {
  stepsItemVariants,
  stepsStatusTransition,
  stepsTitleClass,
  stepsVariants,
};
