import { Button } from "@erbium/ui/components/button";
import {
  Sheet,
  SheetTrigger,
  SheetPanel,
  SheetHeader,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@erbium/ui/components/sheet";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: NonNullable<ComponentProps<typeof SheetPanel>["side"]>;
  showCloseButton: boolean;
  defaultOpen: boolean;
}

export const defaultProps = {
  defaultOpen: false,
  showCloseButton: true,
  side: "right",
} satisfies PlaygroundProps;

export default function SheetPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Sheet key={String(args.defaultOpen)} defaultOpen={args.defaultOpen}>
      <SheetTrigger render={<Button variant="outline">Open sheet</Button>} />
      <SheetPanel side={args.side} showCloseButton={args.showCloseButton}>
        <SheetHeader>
          <SheetTitle>Sheet title</SheetTitle>
          <SheetDescription>Sheet description.</SheetDescription>
        </SheetHeader>
        <SheetContent>Sheet content.</SheetContent>
      </SheetPanel>
    </Sheet>
  );
}
