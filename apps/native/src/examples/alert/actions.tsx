import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@erbium/ui-native/components/alert";
import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const Example = () => (
  <View className="gap-related">
    <Alert>
      <AlertTitle>A new version is ready</AlertTitle>
      <AlertAction>
        <Button size="sm" variant="outline">
          Update
        </Button>
      </AlertAction>
    </Alert>
    <Alert variant="error">
      <AlertTitle>You are offline</AlertTitle>
      <AlertDescription>Changes are kept on this phone.</AlertDescription>
      <AlertAction>
        <Button size="sm" variant="outline">
          Retry
        </Button>
      </AlertAction>
    </Alert>
  </View>
);

export default Example;
