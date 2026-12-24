import { cva } from "class-variance-authority";

const chipSizes = {
  xs: "min-h-control-xs gap-joined px-1.5 text-metadata [--chip-cover:calc(var(--control-height-embedded)-(--spacing(1.5)))] [--chip-media:--spacing(3)]",
  sm: "min-h-control-xs px-2 text-control-sm [--chip-cover:calc(var(--control-height-embedded)-(--spacing(2)))] [--chip-media:--spacing(3.5)]",
  default:
    "min-h-control-sm px-2 text-control-sm [--chip-cover:calc(var(--control-height-embedded)-(--spacing(1.5)))] [--chip-media:--spacing(3.5)]",
  lg: "min-h-control gap-related px-2 text-control-sm [--chip-cover:calc(var(--control-height-embedded)-(--spacing(1)))] [--chip-media:--spacing(4)]",
};

export const chipVariants = cva("", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: chipSizes,
  },
});
