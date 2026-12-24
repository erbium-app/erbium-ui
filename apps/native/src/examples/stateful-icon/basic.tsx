import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import { StatefulIcon } from "@erbium/ui-native/components/stateful-icon";
import * as React from "react";

const icons = {
  off: <Icon name="eye-off" />,
  on: <Icon name="eye" />,
};

const Example = () => {
  const [visible, setVisible] = React.useState(true);

  return (
    <Button
      aria-label={visible ? "Hide balance" : "Show balance"}
      className="self-center"
      onPress={() => {
        setVisible(!visible);
      }}
      size="icon-lg"
      variant="outline"
    >
      <StatefulIcon icons={icons} state={visible ? "on" : "off"} />
    </Button>
  );
};

export default Example;
