import { cva } from "class-variance-authority";

/**
 * The switch's track and thumb geometry for each size. The component supplies the surface and
 * state classes; both choices keep the track readable while the thumb occupies its step.
 */
export const switchVariants = cva("h-(--choice-height)", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      default: "w-8 [--choice-height:18.4px] [--switch-thumb:--spacing(3.5)]",
      sm: "w-6 [--choice-height:--spacing(3.5)] [--switch-thumb:--spacing(2.5)]",
    },
  },
});
