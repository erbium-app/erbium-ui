import { Badge } from "@erbium/ui-native/components/badge";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap justify-center gap-related">
    <Badge statusIcon variant="success">
      Paid
    </Badge>
    <Badge statusIcon variant="info">
      Sent
    </Badge>
    <Badge statusIcon variant="warning">
      Due
    </Badge>
    <Badge statusIcon variant="error">
      Failed
    </Badge>
  </View>
);

export default Example;
