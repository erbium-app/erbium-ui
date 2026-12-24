import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";

interface AspectRatioProps extends BoxProps {
  /** Width divided by height, such as `16 / 9`. */
  ratio: number;
}

/** Keeps its proportions at any width. */
const AspectRatio = ({
  className,
  ratio,
  style,
  ...props
}: AspectRatioProps) => (
  <Box
    {...props}
    className={cn("w-full overflow-hidden", className)}
    style={[{ aspectRatio: ratio }, style]}
  />
);

export { AspectRatio };

export type { AspectRatioProps };
