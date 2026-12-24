import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const Example = () => (
  <View className="flex-row items-center justify-center gap-group">
    <Button aria-label="Add" size="icon-xs" variant="outline">
      <Icon name="plus" />
    </Button>
    <Button aria-label="Search" size="icon-sm" variant="outline">
      <Icon name="search-01" />
    </Button>
    <Button aria-label="Send" size="icon">
      <Icon name="arrow-up" />
    </Button>
    <Button aria-label="Like" size="icon-lg" variant="secondary">
      <Icon name="heart" />
    </Button>
  </View>
);

export default Example;
