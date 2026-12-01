import { Button } from "@erbium/ui/components/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
} from "@erbium/ui/components/popover";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: Exclude<
    NonNullable<ComponentProps<typeof PopoverContent>["side"]>,
    "inline-start" | "inline-end"
  >;
  align: "start" | "center" | "end";
  defaultOpen: boolean;
}

export const defaultProps = {
  align: "center",
  defaultOpen: false,
  side: "bottom",
} satisfies PlaygroundProps;

export default function PopoverPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Popover key={String(args.defaultOpen)} defaultOpen={args.defaultOpen}>
      <PopoverTrigger
        render={<Button variant="outline">Open popover</Button>}
      />
      <PopoverContent side={args.side} align={args.align}>
        <PopoverHeader>
          <PopoverTitle>Popover title</PopoverTitle>
          <PopoverDescription>Popover description.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  );
}
