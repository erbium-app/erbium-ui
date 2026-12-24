import { Icon } from "@erbium/ui-native/components/icon";
import { Toggle } from "@erbium/ui-native/components/toggle";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row justify-center gap-group">
    <Toggle defaultPressed>Default</Toggle>
    <Toggle variant="outline">Outline</Toggle>
    <Toggle aria-label="Bookmark" size="icon">
      <Icon name="bookmark-01" />
    </Toggle>
    <Toggle disabled variant="outline">
      Disabled
    </Toggle>
  </View>
);

export default Example;
