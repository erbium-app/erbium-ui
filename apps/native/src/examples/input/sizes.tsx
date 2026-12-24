import { Input } from "@erbium/ui-native/components/input";
import { View } from "react-native";

const Example = () => (
  <View className="gap-related">
    <Input placeholder="Small" size="sm" />
    <Input placeholder="Default" />
    <Input placeholder="Large" size="lg" />
  </View>
);

export default Example;
