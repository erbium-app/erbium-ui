import { Separator } from "@erbium/ui-native/components/separator";
import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row gap-group self-center">
    <Text>Draft</Text>
    <Separator orientation="vertical" />
    <Text>Two pages</Text>
  </View>
);

export default Example;
