import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { Textarea } from "@erbium/ui-native/components/textarea";

const Example = () => (
  <Field>
    <FieldLabel>Bio</FieldLabel>
    <Textarea placeholder="Tell people about yourself" />
    <FieldDescription>Shown on your public page.</FieldDescription>
  </Field>
);

export default Example;
