import { Button } from "@erbium/ui-native/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@erbium/ui-native/components/popover";
import { View } from "react-native";

const sides = ["top", "bottom"] as const;

const Example = () => (
  <View className="items-center gap-group">
    {sides.map((side) => (
      <Popover key={side}>
        <PopoverTrigger render={<Button variant="outline">{side}</Button>} />
        <PopoverContent className="w-48" side={side}>
          It moves to the other side when there is no room.
        </PopoverContent>
      </Popover>
    ))}
  </View>
);

export default Example;
