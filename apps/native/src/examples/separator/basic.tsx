import { Separator } from "@erbium/ui-native/components/separator";
import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";

const Example = () => (
  <View className="gap-group">
    <Text>Above</Text>
    <Separator />
    <Text>Below</Text>
  </View>
);

export default Example;
