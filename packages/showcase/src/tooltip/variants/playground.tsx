import { Button } from "@erbium/ui/components/button";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@erbium/ui/components/tooltip";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: Exclude<
    NonNullable<ComponentProps<typeof TooltipContent>["side"]>,
    "inline-start" | "inline-end"
  >;
  align: "start" | "center" | "end";
  sideOffset: number;
  defaultOpen: boolean;
}

export const defaultProps = {
  align: "center",
  defaultOpen: false,
  side: "top",
  sideOffset: 4,
} satisfies PlaygroundProps;

export default function TooltipPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Tooltip key={String(args.defaultOpen)} defaultOpen={args.defaultOpen}>
      <TooltipTrigger
        render={<Button variant="outline">Hover for tooltip</Button>}
      />
      <TooltipContent
        side={args.side}
        align={args.align}
        sideOffset={args.sideOffset}
      >
        Helpful information
      </TooltipContent>
    </Tooltip>
  );
}
