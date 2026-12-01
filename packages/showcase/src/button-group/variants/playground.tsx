import { Button } from "@erbium/ui/components/button";
import { ButtonGroup } from "@erbium/ui/components/button-group";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  orientation: "horizontal" | "vertical";
  size: Exclude<
    NonNullable<ComponentProps<typeof Button>["size"]>,
    `icon${string}`
  >;
}

export const defaultProps = {
  orientation: "horizontal",
  size: "default",
} satisfies PlaygroundProps;

export default function ButtonGroupPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <ButtonGroup
      aria-label="ButtonGroupPlaygroundExample actions"
      orientation={args.orientation}
    >
      <Button variant="outline" size={args.size}>
        First
      </Button>
      <Button variant="outline" size={args.size}>
        Second
      </Button>
      <Button variant="outline" size={args.size}>
        Third
      </Button>
    </ButtonGroup>
  );
}
