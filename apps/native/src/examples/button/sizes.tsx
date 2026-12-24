import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap items-center gap-related">
    <Button size="xs">Extra small</Button>
    <Button size="sm">Small</Button>
    <Button>Default</Button>
    <Button size="lg">Large</Button>
    <Button aria-label="Add" size="icon" variant="outline">
      <Icon name="plus" />
    </Button>
  </View>
);

export default Example;
