import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const Example = () => (
  <View className="gap-group">
    <Button>Primary</Button>
    <Button variant="secondary">Secondary</Button>
    <Button variant="outline">Outline</Button>
    <Button variant="ghost">Ghost</Button>
    <Button variant="error">Delete</Button>
    <Button variant="link">Link</Button>
  </View>
);

export default Example;
