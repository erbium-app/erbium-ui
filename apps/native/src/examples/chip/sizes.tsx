import { Chip, ChipLabel } from "@erbium/ui-native/components/chip";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const sizes = ["xs", "sm", "default", "lg"] as const;

const Example = () => (
  <View className="items-center gap-group">
    {sizes.map((size) => (
      <Chip className="self-center" key={size} size={size}>
        <Icon name="file-01" />
        <ChipLabel>Contract.pdf</ChipLabel>
      </Chip>
    ))}
  </View>
);

export default Example;
