import { Avatar, AvatarFallback } from "@erbium/ui-native/components/avatar";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const icons = ["user", "bot", "building-02"] as const;

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    {icons.map((name) => (
      <Avatar key={name} size="lg">
        <AvatarFallback>
          <Icon name={name} />
        </AvatarFallback>
      </Avatar>
    ))}
  </View>
);

export default Example;
