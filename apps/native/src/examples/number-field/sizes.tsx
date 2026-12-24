import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@erbium/ui-native/components/number-field";
import { View } from "react-native";

const sizes = ["sm", "default", "lg"] as const;

const Example = () => (
  <View className="w-40 gap-related self-center">
    {sizes.map((size) => (
      <NumberField defaultValue={8} key={size} size={size}>
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput aria-label={`Size ${size}`} />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    ))}
  </View>
);

export default Example;
