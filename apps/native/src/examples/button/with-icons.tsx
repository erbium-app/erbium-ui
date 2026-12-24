import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const Example = () => (
  <View className="items-center gap-group">
    <Button>
      <Icon name="plus" />
      Add member
    </Button>
    <Button variant="outline">
      Download
      <Icon name="download-01" />
    </Button>
    <Button variant="error">
      <Icon name="trash" />
      Delete
    </Button>
  </View>
);

export default Example;
