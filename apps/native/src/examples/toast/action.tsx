import { Button } from "@erbium/ui-native/components/button";
import { toast } from "@erbium/ui-native/components/toast";

const Example = () => (
  <Button
    className="self-center"
    onPress={() => {
      toast.add({
        actionProps: { children: "Undo" },
        description: "Moved to the bin.",
        title: "Deleted",
      });
    }}
    variant="outline"
  >
    Delete
  </Button>
);

export default Example;
