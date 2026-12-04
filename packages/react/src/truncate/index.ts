import { TruncateRoot } from "./parts";

/**
 * Text that CSS cuts off. `Root` renders the whole text and reports whether any of it is hidden,
 * so a fade or a tooltip shows only then. `splitMiddle` from the core cuts a name in its middle.
 */
const Truncate = {
  Root: TruncateRoot,
};

export { Truncate };

export type { TruncateRootProps, TruncateRootState } from "./parts";

export * from "./core";
