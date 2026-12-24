import { Switch } from "@erbium/ui-native/components/switch";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    <Switch aria-label="Small" defaultChecked size="sm" />
    <Switch aria-label="Default" defaultChecked />
  </View>
);

export default Example;
