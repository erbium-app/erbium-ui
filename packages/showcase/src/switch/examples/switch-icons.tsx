import { Field, FieldLabel } from "@erbium/ui/components/field";
import { Icon } from "@erbium/ui/components/icon";
import {
  Switch,
  SwitchEndIcon,
  SwitchStartIcon,
  SwitchThumb,
} from "@erbium/ui/components/switch";

export default function SwitchIconsExample() {
  return (
    <div className="flex flex-col gap-group">
      <Field orientation="horizontal">
        <Switch defaultChecked>
          <SwitchStartIcon>
            <Icon name="check" />
          </SwitchStartIcon>
          <SwitchEndIcon>
            <Icon name="x" />
          </SwitchEndIcon>
          <SwitchThumb />
        </Switch>
        <FieldLabel>Track icons</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Switch>
          <SwitchThumb>
            <Icon name="sun-01" />
          </SwitchThumb>
        </Switch>
        <FieldLabel>Thumb icon</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Switch>
          <SwitchStartIcon>
            <Icon name="moon" />
          </SwitchStartIcon>
          <SwitchEndIcon>
            <Icon name="sun-01" />
          </SwitchEndIcon>
          <SwitchThumb />
        </Switch>
        <FieldLabel>Dark mode</FieldLabel>
      </Field>
    </div>
  );
}
