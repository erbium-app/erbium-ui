import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@erbium/ui-native/components/progress";
import { View } from "react-native";

const Example = () => (
  <View className="gap-section">
    <Progress value={64}>
      <ProgressLabel>Uploading</ProgressLabel>
      <ProgressValue />
    </Progress>
    <Progress value={null}>
      <ProgressLabel>Preparing</ProgressLabel>
    </Progress>
  </View>
);

export default Example;
