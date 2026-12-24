import { Badge } from "@erbium/ui-native/components/badge";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap justify-center gap-related">
    <Badge variant="tag-gray">Archive</Badge>
    <Badge variant="tag-red">Bug</Badge>
    <Badge variant="tag-orange">Research</Badge>
    <Badge variant="tag-yellow">Idea</Badge>
    <Badge variant="tag-green">Growth</Badge>
    <Badge variant="tag-cyan">Data</Badge>
    <Badge variant="tag-blue">Mobile</Badge>
    <Badge variant="tag-purple">Design</Badge>
    <Badge variant="tag-magenta">Brand</Badge>
  </View>
);

export default Example;
