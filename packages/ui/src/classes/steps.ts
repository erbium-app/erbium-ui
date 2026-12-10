import { cva } from "class-variance-authority";

/*
 * The layout steps share, whether they only show a sequence (`Steps`) or move through one
 * (`Stepper`). The marker sits at the start of its item, so the line and everything under the
 * title can be placed from `--steps-marker`, its size.
 */

const stepsVariants = cva(
  "m-0 flex w-full min-w-0 list-none p-0 [--steps-marker:1.75rem] [counter-reset:steps]",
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
  "relative m-0 flex min-w-0 [counter-increment:steps]",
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

/** Centres the title's first line on the marker beside it, at any type size. */
const stepsTitleOffset = "mt-[calc((var(--steps-marker)-1lh)/2)]";

export { stepsItemVariants, stepsTitleOffset, stepsVariants };
