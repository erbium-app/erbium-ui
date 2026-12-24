import { Spinner } from "@erbium/ui-native/components/spinner";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    <Spinner size="xs" />
    <Spinner size="sm" />
    <Spinner />
    <Spinner size="lg" />
    <Spinner size="xl" />
  </View>
);

export default Example;
