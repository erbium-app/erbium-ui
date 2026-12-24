import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { Switch } from "@erbium/ui-native/components/switch";

const Example = () => (
  <Field orientation="horizontal">
    <FieldContent>
      <FieldLabel>Weekly summary</FieldLabel>
      <FieldDescription>Sent on Monday morning.</FieldDescription>
    </FieldContent>
    <Switch defaultChecked />
  </Field>
);

export default Example;
