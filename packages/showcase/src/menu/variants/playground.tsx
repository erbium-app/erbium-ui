import { Button } from "@erbium/ui/components/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: Exclude<
    NonNullable<ComponentProps<typeof MenuContent>["side"]>,
    "inline-start" | "inline-end"
  >;
  align: "start" | "center" | "end";
  defaultOpen: boolean;
}

export const defaultProps = {
  align: "start",
  defaultOpen: false,
  side: "bottom",
} satisfies PlaygroundProps;

export default function MenuPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Menu key={String(args.defaultOpen)} defaultOpen={args.defaultOpen}>
      <MenuTrigger render={<Button variant="outline">Open menu</Button>} />
      <MenuContent side={args.side} align={args.align}>
        <MenuList>
          <MenuItem>Profile</MenuItem>
          <MenuItem>Settings</MenuItem>
        </MenuList>
      </MenuContent>
    </Menu>
  );
}
