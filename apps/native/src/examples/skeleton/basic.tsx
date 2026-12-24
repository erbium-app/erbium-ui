import { Skeleton } from "@erbium/ui-native/components/skeleton";
import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    <Skeleton className="size-10 rounded-full" />
    <Skeleton>
      <Text>Ada Lovelace, London</Text>
    </Skeleton>
  </View>
);

export default Example;
