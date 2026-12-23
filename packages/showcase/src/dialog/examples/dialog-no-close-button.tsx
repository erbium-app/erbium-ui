import { Button } from "@erbium/ui/components/button";
import {
  Dialog,
  DialogPanel,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui/components/dialog";

export default function DialogNoCloseButtonExample() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        No Close Button
      </DialogTrigger>
      <DialogPanel showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>No Close Button</DialogTitle>
          <DialogDescription>
            The corner close button is hidden.
          </DialogDescription>
        </DialogHeader>
        <DialogContent>Press Escape or click outside to close.</DialogContent>
      </DialogPanel>
    </Dialog>
  );
}
