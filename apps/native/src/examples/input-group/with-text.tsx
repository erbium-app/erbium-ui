import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@erbium/ui-native/components/input-group";
import { View } from "react-native";

const Example = () => (
  <View className="gap-group">
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>https://</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        aria-label="Site"
        autoCapitalize="none"
        placeholder="example.com"
      />
    </InputGroup>
    <InputGroup>
      <InputGroupInput
        aria-label="Price"
        inputMode="decimal"
        placeholder="0.00"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupText>EUR</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  </View>
);

export default Example;
