import { Button } from "@erbium/ui-native/components/button";
import { toast } from "@erbium/ui-native/components/toast";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row flex-wrap gap-related">
    <Button
      onPress={() => {
        toast.add({ title: "Saved", type: "success" });
      }}
      variant="outline"
    >
      Success
    </Button>
    <Button
      onPress={() => {
        toast.add({
          actionProps: { children: "Undo" },
          description: "Moved to the bin.",
          title: "Deleted",
        });
      }}
      variant="outline"
    >
      With an action
    </Button>
  </View>
);

export default Example;
