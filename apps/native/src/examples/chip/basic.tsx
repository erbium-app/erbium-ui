import {
  Chip,
  ChipIndicator,
  ChipLabel,
  ChipRemove,
} from "@erbium/ui-native/components/chip";
import * as React from "react";
import { View } from "react-native";

const Example = () => {
  const [chips, setChips] = React.useState(["Design", "Mobile", "Urgent"]);

  return (
    <View className="flex-row flex-wrap justify-center gap-related">
      {chips.map((name) => (
        <Chip key={name}>
          <ChipIndicator />
          <ChipLabel>{name}</ChipLabel>
          <ChipRemove
            onPress={() => {
              setChips(chips.filter((chip) => chip !== name));
            }}
          />
        </Chip>
      ))}
    </View>
  );
};

export default Example;
