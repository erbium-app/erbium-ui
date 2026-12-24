/* The tones of badges and chips. */
const toneClassNames = {
  default: "surface-fill-primary text-primary-foreground",
  error: "surface-tint-error-soft text-error-soft-foreground",
  ghost: "surface-flat",
  "ghost-error": "surface-ghost-error-soft text-error-soft-foreground",
  "ghost-info": "surface-ghost-info-soft text-info-soft-foreground",
  "ghost-success": "surface-ghost-success-soft text-success-soft-foreground",
  "ghost-warning": "surface-ghost-warning-soft text-warning-soft-foreground",
  info: "surface-tint-info-soft text-info-soft-foreground",
  link: "text-link",
  outline: "surface-control text-foreground",
  secondary: "surface-flat bg-secondary text-secondary-foreground",
  success: "surface-tint-success-soft text-success-soft-foreground",
  "tag-blue": "surface-tag-blue text-tag-blue",
  "tag-cyan": "surface-tag-cyan text-tag-cyan",
  "tag-gray": "surface-tag-gray text-tag-gray",
  "tag-green": "surface-tag-green text-tag-green",
  "tag-magenta": "surface-tag-magenta text-tag-magenta",
  "tag-orange": "surface-tag-orange text-tag-orange",
  "tag-purple": "surface-tag-purple text-tag-purple",
  "tag-red": "surface-tag-red text-tag-red",
  "tag-yellow": "surface-tag-yellow text-tag-yellow-foreground",
  warning: "surface-tint-warning-soft text-warning-soft-foreground",
} as const;

export { toneClassNames };
