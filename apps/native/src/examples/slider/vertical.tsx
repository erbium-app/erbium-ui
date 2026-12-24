import { Slider } from "@erbium/ui-native/components/slider";
import { View } from "react-native";

const Example = () => (
  <View className="h-48 flex-row justify-center">
    <Slider aria-label="Volume" defaultValue={40} orientation="vertical" />
  </View>
);

export default Example;
