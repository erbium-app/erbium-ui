import { Switch } from "@erbium/ui-native/components/switch";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center gap-group">
    <Switch aria-label="Small" defaultChecked size="sm" />
    <Switch aria-label="Default" defaultChecked />
    <Switch aria-label="Disabled" disabled />
  </View>
);

export default Example;
