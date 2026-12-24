import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const Example = () => (
  <View className="items-center gap-group">
    <Button disabled>Primary</Button>
    <Button disabled variant="outline">
      Outline
    </Button>
    <Button disabled variant="error">
      Delete
    </Button>
  </View>
);

export default Example;
