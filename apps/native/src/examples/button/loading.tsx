import { Button } from "@erbium/ui-native/components/button";

const save = async () => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 1500);
  });
};

const Example = () => (
  <Button
    onPress={async () => {
      await save();
    }}
  >
    Save
  </Button>
);

export default Example;
