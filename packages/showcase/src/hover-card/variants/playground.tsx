import { Button } from "@erbium/ui/components/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@erbium/ui/components/hover-card";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: Exclude<
    NonNullable<ComponentProps<typeof HoverCardContent>["side"]>,
    "inline-start" | "inline-end"
  >;
  align: "start" | "center" | "end";
  sideOffset: number;
  defaultOpen: boolean;
}

export const defaultProps = {
  align: "center",
  defaultOpen: false,
  side: "bottom",
  sideOffset: 4,
} satisfies PlaygroundProps;

export default function HoverCardPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <HoverCard key={String(args.defaultOpen)} defaultOpen={args.defaultOpen}>
      <HoverCardTrigger
        render={<Button variant="link">Hover for card</Button>}
      />
      <HoverCardContent
        side={args.side}
        align={args.align}
        sideOffset={args.sideOffset}
      >
        Preview content
      </HoverCardContent>
    </HoverCard>
  );
}
