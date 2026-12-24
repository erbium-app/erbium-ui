import type * as React from "react";

/** A part's props with one string of classes, and children that are content rather than a function. */
type Styled<TProps> = Omit<TProps, "children" | "className"> & {
  children?: React.ReactNode;
  className?: string | undefined;
};

export type { Styled };
