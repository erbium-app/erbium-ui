import { cva } from "class-variance-authority";

const markerVariants = cva(
  "group/marker relative flex min-h-4 w-full items-center gap-related text-start text-caption text-muted-foreground [&_svg:not([class*='size-'])]:size-4 [a]:underline [a]:underline-offset-3 [a]:hover:text-foreground",
  {
    variants: {
      variant: {
        border: "carve-bottom pb-2",
        default: "",
        separator: "before:me-1 after:ms-1",
      },
    },
  },
);

export { markerVariants };
