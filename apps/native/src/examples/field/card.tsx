import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { Switch } from "@erbium/ui-native/components/switch";

const Example = () => (
  <FieldGroup>
    <Field orientation="horizontal" variant="card">
      <FieldContent>
        <FieldLabel>Two-step sign in</FieldLabel>
        <FieldDescription>Ask for a code on new devices.</FieldDescription>
      </FieldContent>
      <Switch defaultChecked />
    </Field>
    <Field disabled orientation="horizontal" variant="card">
      <FieldContent>
        <FieldLabel>Passkeys</FieldLabel>
        <FieldDescription>Not available on this device.</FieldDescription>
      </FieldContent>
      <Switch />
    </Field>
  </FieldGroup>
);

export default Example;
