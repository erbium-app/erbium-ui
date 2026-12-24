import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap gap-related">
    <Button>Primary</Button>
    <Button variant="outline">Outline</Button>
    <Button variant="secondary">Secondary</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="error">Delete</Button>
    <Button disabled>Disabled</Button>
  </View>
);

export default Example;
