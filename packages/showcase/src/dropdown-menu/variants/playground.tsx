import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuList,
} from "@erbium/ui/components/dropdown-menu";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: Exclude<
    NonNullable<ComponentProps<typeof DropdownMenuContent>["side"]>,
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

export default function DropdownMenuPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <DropdownMenu key={String(args.defaultOpen)} defaultOpen={args.defaultOpen}>
      <DropdownMenuTrigger
        render={<Button variant="outline">Open menu</Button>}
      />
      <DropdownMenuContent side={args.side} align={args.align}>
        <DropdownMenuList>
          <DropdownMenuItem>Profile</DropdownMenuItem>
          <DropdownMenuItem>Settings</DropdownMenuItem>
        </DropdownMenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
