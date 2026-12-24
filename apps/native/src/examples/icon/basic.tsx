import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    <Icon name="search-01" />
    <Icon className="size-5 text-success" name="circle-check" />
    <Icon className="size-6 text-link" name="info" />
  </View>
);

export default Example;
