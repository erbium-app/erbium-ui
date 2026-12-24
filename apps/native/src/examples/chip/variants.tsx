import { Chip, ChipLabel } from "@erbium/ui-native/components/chip";
import { View } from "react-native";

const variants = ["outline", "default", "secondary", "soft", "subtle"] as const;

const Example = () => (
  <View className="flex-row flex-wrap justify-center gap-related">
    {variants.map((variant) => (
      <Chip key={variant} variant={variant}>
        <ChipLabel>{variant}</ChipLabel>
      </Chip>
    ))}
  </View>
);

export default Example;
