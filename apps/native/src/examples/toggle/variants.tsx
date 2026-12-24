import { Text } from "@erbium/ui-native/components/text";
import { Toggle } from "@erbium/ui-native/components/toggle";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row gap-related">
    <Toggle aria-label="Bold" defaultPressed size="icon">
      <Text className="font-sans-bold">B</Text>
    </Toggle>
    <Toggle variant="outline">Pin</Toggle>
  </View>
);

export default Example;
