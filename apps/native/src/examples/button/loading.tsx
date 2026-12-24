import { Button } from "@erbium/ui-native/components/button";
import { View } from "react-native";

const save = async () => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 1500);
  });
};

const Example = () => (
  <View className="items-center gap-group">
    <Button
      onPress={async () => {
        await save();
      }}
    >
      Save
    </Button>
    <Button
      loadingLabel="Sending"
      onPress={async () => {
        await save();
      }}
      successLabel="Sent"
      variant="outline"
    >
      Send invitation
    </Button>
  </View>
);

export default Example;
