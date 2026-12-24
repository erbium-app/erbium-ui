import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
} from "@erbium/ui-native/components/avatar";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    {(["sm", "default", "lg"] as const).map((size) => (
      <Avatar key={size} size={size}>
        <AvatarFallback>AL</AvatarFallback>
        <AvatarBadge />
      </Avatar>
    ))}
  </View>
);

export default Example;
