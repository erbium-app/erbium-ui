import { Slider } from "@erbium/ui-native/components/slider";
import { View } from "react-native";

const Example = () => (
  <View className="gap-group">
    <Slider aria-label="Volume" defaultValue={40} />
    <Slider aria-label="Price" defaultValue={[20, 60]} />
  </View>
);

export default Example;
