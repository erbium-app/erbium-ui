/*
 * The round close button that straddles a surface's top-end corner. The surface is notched
 * around it and shows it on hover or focus, or always where there is no hover. Mark the surface
 * `data-notch="surface"` and the button, its direct child, `data-notch="badge"`; the notch
 * lives in styles/notch.css.
 */
const notchBadgeClassName =
  "touch-target absolute -inset-e-(--notch-badge-offset) -top-(--notch-badge-offset) z-30 inline-flex size-(--notch-badge-size) items-center justify-center rounded-full surface-control text-muted-foreground [--surface-face:var(--notch-badge-face)] transition-colors duration-150 outline-none hover:text-foreground focus-visible:[--surface-rim:var(--ring)] motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3";

export { notchBadgeClassName };
