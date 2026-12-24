import { cva } from "class-variance-authority";

/** Each size's height, for the room around it that counts as touching it. */
const controlHeights = { default: 32, lg: 36, sm: 28, xs: 24 } as const;

const buttonClassNames = {
  default: "control-size text-control-sm",
  icon: "size-control",
  "icon-lg": "size-control-lg",
  "icon-sm": "size-control-sm rounded-md",
  "icon-xs": "size-control-xs rounded-md",
  lg: "control-size-lg text-control",
  sm: "control-size-sm rounded-md text-control-sm",
  xs: "control-size-xs rounded-md text-control-sm",
} as const;

type ButtonSize = keyof typeof buttonClassNames;

const buttonIconClassNames = {
  default: "size-control-icon",
  icon: "size-control-icon",
  "icon-lg": "size-control-icon-lg",
  "icon-sm": "size-control-icon-sm",
  "icon-xs": "size-control-icon-sm",
  lg: "size-control-icon-lg",
  sm: "size-control-icon-sm",
  xs: "size-control-icon-sm",
} as const satisfies Record<ButtonSize, string>;

const isIconSize = (size: ButtonSize) => size.startsWith("icon");

const heightOf = (size: ButtonSize) => {
  if (size === "icon") {
    return controlHeights.default;
  }

  return controlHeights[
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion, anti-slop/require-safety-comment-for-type-assertion -- every icon size is `icon-` and a control size.
    size.replace("icon-", "") as keyof typeof controlHeights
  ];
};

/* Each variant names one surface, which brings its own pressed, focused, invalid and disabled
   states. */
const buttonVariants = cva(
  "shrink-0 flex-row items-center justify-center rounded-lg data-disabled:opacity-50",
  {
    defaultVariants: { size: "default", variant: "default" },
    variants: {
      size: buttonClassNames,
      variant: {
        default: "surface-fill-primary text-primary-foreground",
        embedded: "bg-transparent text-muted-foreground active:opacity-60",
        error: "surface-fill-error text-error-foreground",
        ghost: "surface-flat text-foreground",
        "ghost-error": "surface-ghost-error-soft text-error-soft-foreground",
        "ghost-info": "surface-ghost-info-soft text-info-soft-foreground",
        "ghost-success":
          "surface-ghost-success-soft text-success-soft-foreground",
        "ghost-warning":
          "surface-ghost-warning-soft text-warning-soft-foreground",
        info: "surface-fill-info text-info-foreground",
        link: "text-link active:opacity-60",
        outline: "surface-control text-foreground",
        secondary: "surface-flat bg-secondary text-secondary-foreground",
        success: "surface-fill-success text-success-foreground",
        warning: "surface-fill-warning text-warning-foreground",
      },
    },
  }
);

export {
  buttonIconClassNames,
  buttonClassNames,
  buttonVariants,
  heightOf,
  isIconSize,
};

export type { ButtonSize };
