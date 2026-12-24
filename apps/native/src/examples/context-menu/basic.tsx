import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui-native/components/context-menu";
import { Icon } from "@erbium/ui-native/components/icon";
import { MenuItem } from "@erbium/ui-native/components/menu";
import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";

const Example = () => (
  <ContextMenu>
    <ContextMenuTrigger>
      <View className="h-32 items-center justify-center rounded-lg surface-well">
        <Text className="text-muted-foreground">Press and hold</Text>
      </View>
    </ContextMenuTrigger>
    <ContextMenuContent>
      <MenuItem>
        <Icon name="copy" />
        Copy
      </MenuItem>
      <MenuItem variant="error">
        <Icon name="trash" />
        Delete
      </MenuItem>
    </ContextMenuContent>
  </ContextMenu>
);

export default Example;
