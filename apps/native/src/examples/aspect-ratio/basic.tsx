import { AspectRatio } from "@erbium/ui-native/components/aspect-ratio";
import { Text } from "@erbium/ui-native/components/text";

const Example = () => (
  <AspectRatio
    className="items-center justify-center rounded-lg bg-muted"
    ratio={16 / 9}
  >
    <Text className="text-muted-foreground">16 / 9</Text>
  </AspectRatio>
);

export default Example;
