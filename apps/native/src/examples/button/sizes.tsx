import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const Example = () => (
  <View className="items-center gap-group">
    <Button size="xs">Extra small</Button>
    <Button size="sm">Small</Button>
    <Button>Default</Button>
    <Button size="lg">Large</Button>
  </View>
);

export default Example;
