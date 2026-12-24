import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@erbium/ui-native/components/progress";

const Example = () => (
  <Progress value={64}>
    <ProgressLabel>Uploading</ProgressLabel>
    <ProgressValue />
  </Progress>
);

export default Example;
