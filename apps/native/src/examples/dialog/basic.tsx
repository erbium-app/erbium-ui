import { Button } from "@erbium/ui-native/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui-native/components/dialog";
import { Field, FieldLabel } from "@erbium/ui-native/components/field";
import { Input } from "@erbium/ui-native/components/input";

const Example = () => (
  <Dialog>
    <DialogTrigger
      render={
        <Button className="self-center" variant="outline">
          Rename
        </Button>
      }
    />
    <DialogPanel>
      <DialogHeader>
        <DialogTitle>Rename file</DialogTitle>
        <DialogDescription>Links to it keep working.</DialogDescription>
      </DialogHeader>
      <DialogContent>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input defaultValue="Notes" />
        </Field>
      </DialogContent>
      <DialogFooter>
        <DialogClose render={<Button>Save</Button>} />
      </DialogFooter>
    </DialogPanel>
  </Dialog>
);

export default Example;
