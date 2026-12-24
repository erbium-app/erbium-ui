import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";

const Example = () => (
  <View className="items-center gap-group">
    <Text className="text-display">Display</Text>
    <Text className="text-title">Title</Text>
    <Text className="text-subtitle">Subtitle</Text>
    <Text className="text-body">Body</Text>
    <Text className="text-metadata text-muted-foreground">Metadata</Text>
  </View>
);

export default Example;
