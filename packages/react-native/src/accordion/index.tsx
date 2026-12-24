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

type AccordionValue = readonly string[];

type AccordionChangeDetails = ChangeDetails<"trigger-press">;

interface AccordionItemState extends StateValues {
  disabled: boolean;
  open: boolean;
}

interface AccordionRootProps extends ViewPartProps<{ disabled: boolean }> {
  /** The items open at first. */
  defaultValue?: AccordionValue | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** Lets several items stay open. @default false */
  multiple?: boolean | undefined;
  onValueChange?:
    | ((value: string[], details: AccordionChangeDetails) => void)
    | undefined;
  /** The open items. */
  value?: AccordionValue | undefined;
}

interface AccordionItemProps extends ViewPartProps<AccordionItemState> {
  disabled?: boolean | undefined;
  /** Names the item in the accordion's value. */
  value: string;
}

type AccordionHeaderProps = ViewPartProps<AccordionItemState>;

type AccordionTriggerProps = PressablePartProps<AccordionItemState>;

interface AccordionPanelProps extends ViewPartProps<AccordionItemState> {
  /** Keeps a closed panel mounted, out of sight and out of reach. @default false */
  keepMounted?: boolean | undefined;
}

interface AccordionContext {
  disabled: boolean;
  toggle: (item: string, event: GestureResponderEvent) => void;
  value: AccordionValue;
}

const [RootContext, useAccordion] =
  createPartContext<AccordionContext>("Accordion.Root");

const [ItemContext, useItem] = createPartContext<{
  state: AccordionItemState;
  value: string;
}>("Accordion.Item");

const none: AccordionValue = [];

/** Holds which items are open. */
const Root = ({
  defaultValue = none,
  disabled = false,
  multiple = false,
  onValueChange,
  value: valueProp,
  ...props
}: AccordionRootProps) => {
  const [value, setValue] = useControlledState<AccordionValue, "trigger-press">(
    {
      defaultValue,
      onChange: (next, details) => onValueChange?.([...next], details),
      value: valueProp,
    }
  );

  const context = React.useMemo(
    () => ({
      toggle: (item: string, event: GestureResponderEvent) => {
        const others = multiple ? value.filter((open) => open !== item) : none;

        setValue(
          value.includes(item) ? others : [...others, item],
          "trigger-press",
          event
        );
      },
      disabled,
      value,
    }),
    [disabled, multiple, setValue, value]
  );

  return (
    <RootContext.Provider value={context}>
      <Part as="view" props={props} state={{ disabled }} />
    </RootContext.Provider>
  );
};

const Item = ({ disabled = false, value, ...props }: AccordionItemProps) => {
  const accordion = useAccordion("Accordion.Item");
  const isDisabled = accordion.disabled || disabled;
  const open = accordion.value.includes(value);

  const context = React.useMemo(
    () => ({ state: { disabled: isDisabled, open }, value }),
    [isDisabled, open, value]
  );

  return (
    <ItemContext.Provider value={context}>
      <Part as="view" props={props} state={context.state} />
    </ItemContext.Provider>
  );
};

/** Holds the trigger. The trigger is the heading's only content, so it is what gets read. */
const Header = (props: AccordionHeaderProps) => {
  const { state } = useItem("Accordion.Header");

  return <Part as="view" props={props} state={state} />;
};

const Trigger = (props: AccordionTriggerProps) => {
  const { toggle } = useAccordion("Accordion.Trigger");
  const { state, value } = useItem("Accordion.Trigger");

  return (
    <Part
      as="pressable"
      own={{
        "aria-expanded": state.open,
        disabled: state.disabled,
        onPress: (event: GestureResponderEvent) => {
          toggle(value, event);
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

const Panel = ({ keepMounted = false, ...props }: AccordionPanelProps) => {
  const { state } = useItem("Accordion.Panel");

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

/** A list of headings that each show and hide a panel. */
const Accordion = { Header, Item, Panel, Root, Trigger };

export { Accordion };

export type {
  AccordionChangeDetails,
  AccordionHeaderProps,
  AccordionItemProps,
  AccordionItemState,
  AccordionPanelProps,
  AccordionRootProps,
  AccordionTriggerProps,
  AccordionValue,
};
