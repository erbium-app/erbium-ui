import { Button } from "@erbium/ui-native/components/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerPanel,
  DrawerTitle,
  DrawerTrigger,
} from "@erbium/ui-native/components/drawer";
import {
  Item,
  ItemContent,
  ItemTitle,
} from "@erbium/ui-native/components/item";

const stops = Array.from({ length: 24 }, (_, index) => `Stop ${index + 1}`);

const Example = () => (
  <Drawer snapPoints={[0.4, 1]}>
    <DrawerTrigger
      render={
        <Button className="self-center" variant="outline">
          Show stops
        </Button>
      }
    />
    <DrawerPanel>
      <DrawerHeader>
        <DrawerTitle>Stops</DrawerTitle>
      </DrawerHeader>
      <DrawerContent>
        {stops.map((stop) => (
          <Item key={stop}>
            <ItemContent>
              <ItemTitle>{stop}</ItemTitle>
            </ItemContent>
          </Item>
        ))}
      </DrawerContent>
    </DrawerPanel>
  </Drawer>
);

export default Example;
