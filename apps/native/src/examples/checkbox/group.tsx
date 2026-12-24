import { Checkbox, CheckboxGroup } from "@erbium/ui-native/components/checkbox";
import { FieldItem, FieldLabel } from "@erbium/ui-native/components/field";

const Example = () => (
  <CheckboxGroup className="self-center" defaultValue={["mail"]}>
    <FieldItem orientation="horizontal">
      <Checkbox value="mail" />
      <FieldLabel>Mail</FieldLabel>
    </FieldItem>
    <FieldItem orientation="horizontal">
      <Checkbox value="push" />
      <FieldLabel>Push</FieldLabel>
    </FieldItem>
  </CheckboxGroup>
);

export default Example;
