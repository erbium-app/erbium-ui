import { Spinner } from "@erbium/ui-native/components/spinner";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center gap-group">
    <Spinner size="sm" />
    <Spinner />
  </View>
);

export default Example;
