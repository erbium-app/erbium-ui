import { Button } from "@erbium/ui-native/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerPanel,
  DrawerTitle,
  DrawerTrigger,
} from "@erbium/ui-native/components/drawer";

const Example = () => (
  <Drawer>
    <DrawerTrigger
      render={
        <Button className="self-center" variant="outline">
          Edit member
        </Button>
      }
    />
    <DrawerPanel>
      <DrawerHeader>
        <DrawerTitle>Sara Ahmadi</DrawerTitle>
        <DrawerDescription>Can edit every project.</DrawerDescription>
      </DrawerHeader>
      <DrawerFooter>
        <Drawer>
          <DrawerTrigger
            render={<Button variant="ghost-error">Remove</Button>}
          />
          <DrawerPanel>
            <DrawerHeader>
              <DrawerTitle>Remove Sara?</DrawerTitle>
              <DrawerDescription>
                Their work stays in the projects.
              </DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline">Keep</Button>} />
              <DrawerClose render={<Button variant="error">Remove</Button>} />
            </DrawerFooter>
          </DrawerPanel>
        </Drawer>
      </DrawerFooter>
    </DrawerPanel>
  </Drawer>
);

export default Example;
