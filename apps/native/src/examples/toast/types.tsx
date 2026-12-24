import { Button } from "@erbium/ui-native/components/button";
import { toast } from "@erbium/ui-native/components/toast";
import { View } from "react-native";

const messages = [
  { title: "Saved", type: "success" },
  { title: "Update available", type: "info" },
  { title: "Storage almost full", type: "warning" },
  { title: "Could not send", type: "error" },
];

const Example = () => (
  <View className="items-center gap-group">
    {messages.map(({ title, type }) => (
      <Button
        key={type}
        onPress={() => {
          toast.add({ title, type });
        }}
        variant="outline"
      >
        {title}
      </Button>
    ))}
  </View>
);

export default Example;
