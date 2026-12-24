import { Checkbox } from "@erbium/ui-native/components/checkbox";
import { Field, FieldLabel } from "@erbium/ui-native/components/field";

const Example = () => (
  <Field className="w-auto self-center" orientation="horizontal">
    <Checkbox defaultChecked />
    <FieldLabel>Send me a receipt</FieldLabel>
  </Field>
);

export default Example;
