import { Badge } from "@erbium/ui-native/components/badge";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap justify-center gap-related">
    <Badge>New</Badge>
    <Badge variant="secondary">Draft</Badge>
    <Badge variant="outline">12</Badge>
    <Badge variant="ghost">Beta</Badge>
  </View>
);

export default Example;
