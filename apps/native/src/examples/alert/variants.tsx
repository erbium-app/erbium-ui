import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@erbium/ui-native/components/alert";
import { View } from "react-native";

const Example = () => (
  <View className="gap-related">
    <Alert>
      <AlertTitle>A new version is ready</AlertTitle>
    </Alert>
    <Alert variant="info">
      <AlertTitle>Prices change on 1 May</AlertTitle>
    </Alert>
    <Alert variant="success">
      <AlertTitle>Payment received</AlertTitle>
    </Alert>
    <Alert variant="warning">
      <AlertTitle>Storage is almost full</AlertTitle>
      <AlertDescription>2 GB of 50 GB is left.</AlertDescription>
    </Alert>
    <Alert variant="error">
      <AlertTitle>Could not save</AlertTitle>
      <AlertDescription>Check your connection and try again.</AlertDescription>
    </Alert>
  </View>
);

export default Example;
