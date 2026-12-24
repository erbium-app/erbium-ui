import { Badge } from "@erbium/ui-native/components/badge";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap gap-related">
    <Badge>New</Badge>
    <Badge variant="secondary">Draft</Badge>
    <Badge variant="outline">12</Badge>
    <Badge statusIcon variant="success">
      Paid
    </Badge>
    <Badge statusIcon variant="warning">
      Due
    </Badge>
    <Badge statusIcon variant="error">
      Failed
    </Badge>
    <Badge loading variant="outline">
      Syncing
    </Badge>
    <Badge variant="tag-purple">Design</Badge>
  </View>
);

export default Example;
