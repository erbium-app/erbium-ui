import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row justify-center gap-section">
    <View className="gap-group">
      <Button variant="success">Approve</Button>
      <Button variant="info">Review</Button>
      <Button variant="warning">Pause</Button>
      <Button variant="error">Reject</Button>
    </View>
    <View className="gap-group">
      <Button variant="ghost-success">Approve</Button>
      <Button variant="ghost-info">Review</Button>
      <Button variant="ghost-warning">Pause</Button>
      <Button variant="ghost-error">Reject</Button>
    </View>
  </View>
);

export default Example;
