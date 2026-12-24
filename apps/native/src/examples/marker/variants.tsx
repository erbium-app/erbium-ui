import { Marker, MarkerContent } from "@erbium/ui-native/components/marker";
import { View } from "react-native";

const Example = () => (
  <View className="gap-group">
    <Marker>
      <MarkerContent>Ada joined</MarkerContent>
    </Marker>
    <Marker variant="separator">
      <MarkerContent>Today</MarkerContent>
    </Marker>
    <Marker variant="border">
      <MarkerContent>Summary</MarkerContent>
    </Marker>
  </View>
);

export default Example;
