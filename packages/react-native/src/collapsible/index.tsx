import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  ViewPartProps,
  StateValues,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

interface CollapsibleState extends StateValues {
  disabled: boolean;
  open: boolean;
}

type CollapsibleChangeDetails = ChangeDetails<"trigger-press">;

interface CollapsibleRootProps extends ViewPartProps<CollapsibleState> {
  /** @default false */
  defaultOpen?: boolean | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, details: CollapsibleChangeDetails) => void)
    | undefined;
  open?: boolean | undefined;
}

type CollapsibleTriggerProps = PressablePartProps<CollapsibleState>;

interface CollapsiblePanelProps extends ViewPartProps<CollapsibleState> {
  /** Keeps the closed panel mounted, out of sight and out of reach. @default false */
  keepMounted?: boolean | undefined;
}

interface CollapsibleContext {
  state: CollapsibleState;
  toggle: (event: GestureResponderEvent) => void;
}

const [Context, useCollapsible] =
  createPartContext<CollapsibleContext>("Collapsible.Root");

/** Groups the parts and holds whether the panel is open. */
const Root = ({
  defaultOpen = false,
  disabled = false,
  onOpenChange,
  open: openProp,
  ...props
}: CollapsibleRootProps) => {
  const [open, setOpen] = useControlledState<boolean, "trigger-press">({
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    value: openProp,
  });

  const context = React.useMemo(
    () => ({
      state: { disabled, open },
      toggle: (event: GestureResponderEvent) => {
        setOpen(!open, "trigger-press", event);
      },
    }),
    [disabled, open, setOpen]
  );

  return (
    <Context.Provider value={context}>
      <Part as="view" props={props} state={context.state} />
    </Context.Provider>
  );
};

/** Opens and closes the panel. */
const Trigger = (props: CollapsibleTriggerProps) => {
  const { state, toggle } = useCollapsible("Collapsible.Trigger");

  return (
    <Part
      as="pressable"
      own={{
        "aria-expanded": state.open,
        disabled: state.disabled,
        onPress: toggle,
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** What the trigger shows and hides. */
const Panel = ({ keepMounted = false, ...props }: CollapsiblePanelProps) => {
  const { state } = useCollapsible("Collapsible.Panel");

  if (!state.open && !keepMounted) {
    return null;
  }

  return (
    <Part
      as="view"
      own={state.open ? {} : { style: { display: "none" } }}
      props={props}
      state={state}
    />
  );
};

/** One panel a button shows and hides. */
const Collapsible = { Panel, Root, Trigger };

export { Collapsible };

export type {
  CollapsibleChangeDetails,
  CollapsiblePanelProps,
  CollapsibleRootProps,
  CollapsibleState,
  CollapsibleTriggerProps,
};
