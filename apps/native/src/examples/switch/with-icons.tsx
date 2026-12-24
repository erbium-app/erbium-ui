import { Icon } from "@erbium/ui-native/components/icon";
import { Switch, SwitchThumb } from "@erbium/ui-native/components/switch";

const Example = () => (
  <Switch aria-label="Alerts" className="self-center" defaultChecked>
    <SwitchThumb>
      <Icon name="bell" />
    </SwitchThumb>
  </Switch>
);

export default Example;
