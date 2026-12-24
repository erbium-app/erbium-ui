import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import type { ChangeDetails } from "#internal/change-details";
import { Part } from "#internal/part";
import type { ViewPartProps, StateValues } from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

type ToggleGroupValue = readonly string[];

type ToggleGroupChangeDetails = ChangeDetails<"press">;

interface ToggleGroupState extends StateValues {
  disabled: boolean;
  multiple: boolean;
  orientation: "horizontal" | "vertical";
}

interface ToggleGroupProps extends ViewPartProps<ToggleGroupState> {
  defaultValue?: ToggleGroupValue | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** Lets several toggles be on. @default false */
  multiple?: boolean | undefined;
  onValueChange?:
    | ((value: string[], details: ToggleGroupChangeDetails) => void)
    | undefined;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The values of the toggles that are on. */
  value?: ToggleGroupValue | undefined;
}

interface ToggleGroupContextValue {
  disabled: boolean;
  toggle: (item: string, event: GestureResponderEvent) => void;
  value: ToggleGroupValue;
}

const ToggleGroupContext = React.createContext<ToggleGroupContextValue | null>(
  null
);

const none: ToggleGroupValue = [];

/** Holds which of its toggles are on. */
const ToggleGroup = ({
  defaultValue = none,
  disabled = false,
  multiple = false,
  onValueChange,
  orientation = "horizontal",
  value: valueProp,
  ...props
}: ToggleGroupProps) => {
  const [value, setValue] = useControlledState<ToggleGroupValue, "press">({
    defaultValue,
    onChange: (next, details) => onValueChange?.([...next], details),
    value: valueProp,
  });

  const context = React.useMemo(
    () => ({
      toggle: (item: string, event: GestureResponderEvent) => {
        const others = multiple ? value.filter((on) => on !== item) : none;

        setValue(
          value.includes(item) ? others : [...others, item],
          "press",
          event
        );
      },
      disabled,
      value,
    }),
    [disabled, multiple, setValue, value]
  );

  return (
    <ToggleGroupContext.Provider value={context}>
      <Part
        as="view"
        own={{ role: "group" }}
        props={props}
        state={{ disabled, multiple, orientation }}
      />
    </ToggleGroupContext.Provider>
  );
};

/** The group around a toggle, or `null`. */
const useToggleGroup = () => React.useContext(ToggleGroupContext);

export { ToggleGroup, useToggleGroup };

export type {
  ToggleGroupChangeDetails,
  ToggleGroupProps,
  ToggleGroupState,
  ToggleGroupValue,
};
