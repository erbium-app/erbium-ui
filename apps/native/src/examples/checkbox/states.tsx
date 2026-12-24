import { Checkbox } from "@erbium/ui-native/components/checkbox";
import { Field, FieldLabel } from "@erbium/ui-native/components/field";
import { View } from "react-native";

const Example = () => (
  <View className="gap-group self-center">
    <Field orientation="horizontal">
      <Checkbox indeterminate />
      <FieldLabel>Some selected</FieldLabel>
    </Field>
    <Field disabled orientation="horizontal">
      <Checkbox defaultChecked />
      <FieldLabel>Included in your plan</FieldLabel>
    </Field>
    <Field invalid orientation="horizontal">
      <Checkbox />
      <FieldLabel>Accept the terms</FieldLabel>
    </Field>
  </View>
);

export default Example;
