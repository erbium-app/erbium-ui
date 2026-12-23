import { Button } from "@erbium/ui/components/button";
import {
  Sheet,
  SheetPanel,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@erbium/ui/components/sheet";

export default function SheetNoCloseButtonExample() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>
        Open Sheet
      </SheetTrigger>
      <SheetPanel showCloseButton={false}>
        <SheetHeader>
          <SheetTitle>No Close Button</SheetTitle>
          <SheetDescription>
            The corner close button is hidden.
          </SheetDescription>
        </SheetHeader>
        <SheetContent>Review your changes.</SheetContent>
      </SheetPanel>
    </Sheet>
  );
}
