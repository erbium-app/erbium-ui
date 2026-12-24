import { Button } from "@erbium/ui-native/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerPanel,
  DrawerTitle,
  DrawerTrigger,
} from "@erbium/ui-native/components/drawer";
import { Field, FieldLabel } from "@erbium/ui-native/components/field";
import { Input } from "@erbium/ui-native/components/input";

const Example = () => (
  <Drawer>
    <DrawerTrigger
      render={
        <Button className="self-center" variant="outline">
          Rename
        </Button>
      }
    />
    <DrawerPanel>
      <DrawerHeader>
        <DrawerTitle>Rename file</DrawerTitle>
        <DrawerDescription>Links to it keep working.</DrawerDescription>
      </DrawerHeader>
      <DrawerContent>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input defaultValue="Notes" />
        </Field>
      </DrawerContent>
      <DrawerFooter>
        <DrawerClose render={<Button variant="outline">Cancel</Button>} />
        <DrawerClose render={<Button>Save</Button>} />
      </DrawerFooter>
    </DrawerPanel>
  </Drawer>
);

export default Example;
