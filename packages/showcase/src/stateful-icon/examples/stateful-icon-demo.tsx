import { Icon } from "@erbium/ui/components/icon";
import { StatefulIcon } from "@erbium/ui/components/stateful-icon";
import { Toggle } from "@erbium/ui/components/toggle";
import { useState } from "react";

export default function StatefulIconExample() {
  const [visible, setVisible] = useState(true);

  return (
    <Toggle
      aria-label="Show password"
      pressed={visible}
      onPressedChange={setVisible}
      variant="outline"
    >
      <StatefulIcon
        state={visible ? "shown" : "hidden"}
        icons={{
          hidden: <Icon name="eye-off" />,
          shown: <Icon name="eye" />,
        }}
      />
    </Toggle>
  );
}
