import { Icon } from "@erbium/ui/components/icon";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui/components/toggle-group";
import type * as React from "react";

export const defaultProps = {
  multiple: false,
  orientation: "horizontal",
  size: "default",
  spacing: 2,
  variant: "default",
} satisfies React.ComponentProps<typeof ToggleGroup>;

export default function ToggleGroupPlaygroundExample(
  args: React.ComponentProps<typeof ToggleGroup> = defaultProps
) {
  const iconOnly = args.size?.startsWith("icon") ?? false;

  return (
    <ToggleGroup {...args}>
      <ToggleGroupItem value="one" aria-label={iconOnly ? "Bold" : undefined}>
        {iconOnly ? <Icon name="bold" /> : "One"}
      </ToggleGroupItem>
      <ToggleGroupItem value="two" aria-label={iconOnly ? "Italic" : undefined}>
        {iconOnly ? <Icon name="italic" /> : "Two"}
      </ToggleGroupItem>
      <ToggleGroupItem
        value="three"
        aria-label={iconOnly ? "Underline" : undefined}
      >
        {iconOnly ? <Icon name="underline" /> : "Three"}
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
