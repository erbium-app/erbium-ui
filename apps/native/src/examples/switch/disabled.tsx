import { Switch } from "@erbium/ui-native/components/switch";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    <Switch aria-label="Off" disabled />
    <Switch aria-label="On" defaultChecked disabled />
  </View>
);

export default Example;
