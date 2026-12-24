import { Icon } from "@erbium/ui-native/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@erbium/ui-native/components/input-group";
import { View } from "react-native";

const Example = () => (
  <View className="gap-related">
    <InputGroup>
      <InputGroupAddon>
        <Icon name="search-01" />
      </InputGroupAddon>
      <InputGroupInput aria-label="Search" placeholder="Search" />
      <InputGroupAddon align="inline-end">
        <InputGroupButton>Go</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
    <InputGroup loading>
      <InputGroupInput aria-label="Site" defaultValue="erbium.app" />
    </InputGroup>
  </View>
);

export default Example;
