import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { useFieldControl } from "#field/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
  StateValues,
} from "#internal/part";
import { createPopup, useControlledOpen } from "#internal/popup";
import type {
  PopupChangeDetails,
  PopupPortalProps,
  PopupRootProps,
  PopupState,
  PositionerProps,
} from "#internal/popup";
import { useControlledState } from "#internal/use-controlled-state";

const popup = createPopup({ modal: true, name: "Select" });

interface SelectOption {
  label: string;
  value: string;
}

/** The options' labels by value, or a list of options. */
type SelectItems = Readonly<Record<string, string>> | readonly SelectOption[];

/** One value or `null`, or a list with `multiple`. */
type SelectRootValue<TMultiple extends boolean> = TMultiple extends true
  ? readonly string[]
  : string | null;

type SelectChangeDetails = PopupChangeDetails;

type SelectValueChangeDetails = ChangeDetails<"item-press">;

interface SelectRootProps<
  TMultiple extends boolean = false,
> extends PopupRootProps {
  defaultValue?: SelectRootValue<TMultiple> | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  /** Gives the trigger the label of a value before the list was ever opened. */
  items?: SelectItems | undefined;
  /** Lets several options be chosen, and keeps the list open. @default false */
  multiple?: TMultiple | undefined;
  onValueChange?:
    | ((
        value: SelectRootValue<TMultiple>,
        details: SelectValueChangeDetails
      ) => void)
    | undefined;
  /** Shows the value and keeps the list closed. @default false */
  readOnly?: boolean | undefined;
  value?: SelectRootValue<TMultiple> | undefined;
}

interface SelectTriggerState extends PopupState {
  disabled: boolean;
  invalid: boolean;
  placeholder: boolean;
  readOnly: boolean;
}

interface SelectItemState extends StateValues {
  disabled: boolean;
  selected: boolean;
}

type SelectTriggerProps = Omit<
  PressablePartProps<SelectTriggerState>,
  "disabled"
>;

type SelectValueProps = Omit<
  TextPartProps<{ placeholder: boolean }>,
  "children"
> & {
  /** Builds the text from the chosen values. By default their labels, joined by commas. */
  children?: ((values: readonly string[]) => React.ReactNode) | undefined;
  /** Shows while nothing is chosen. */
  placeholder?: React.ReactNode;
};

type SelectPortalProps = PopupPortalProps;

type SelectBackdropProps = ViewPartProps<PopupState>;

type SelectPositionerProps = PositionerProps;

type SelectPopupProps = ViewPartProps<PopupState>;

interface SelectItemProps extends Omit<
  PressablePartProps<SelectItemState>,
  "disabled"
> {
  /** @default false */
  disabled?: boolean | undefined;
  value: string;
}

type SelectItemTextProps = TextPartProps<SelectItemState>;

interface SelectItemIndicatorProps extends ViewPartProps<SelectItemState> {
  /** Keeps the mark mounted while the option is not chosen. @default false */
  keepMounted?: boolean | undefined;
}

type SelectGroupProps = ViewPartProps;

type SelectGroupLabelProps = TextPartProps;

type SelectSeparatorProps = ViewPartProps;

interface SelectContext {
  disabled: boolean;
  fieldProps: Record<string, unknown>;
  invalid: boolean;
  labelOf: (value: string) => string;
  readOnly: boolean;
  registerLabel: (value: string, label: string) => void;
  select: (value: string, event: GestureResponderEvent) => void;
  values: readonly string[];
}

const [Context, useSelect] = createPartContext<SelectContext>("Select.Root");

const [ItemContext, useItem] = createPartContext<{
  state: SelectItemState;
  value: string;
}>("Select.Item");

const isList = (items: SelectItems): items is readonly SelectOption[] =>
  Array.isArray(items);

const none: readonly string[] = [];

const toValues = (value: string | null | readonly string[]) => {
  if (value === null) {
    return none;
  }

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the public value is one string or a list.
  return typeof value === "string" ? [value] : value;
};

/** Holds the chosen value and whether the list is open. Renders no element. */
const Root = <TMultiple extends boolean = false>({
  children,
  defaultOpen,
  defaultValue,
  disabled = false,
  invalid = false,
  items,
  multiple,
  onOpenChange,
  onValueChange,
  open,
  readOnly = false,
  value: valueProp,
}: SelectRootProps<TMultiple>) => {
  const list = useControlledOpen({ defaultOpen, onOpenChange, open });
  const [labels, setLabels] = React.useState<Record<string, string>>({});

  const field = useFieldControl(() => {
    if (!disabled && !field.state.disabled) {
      list.setOpen(true, "trigger-press");
    }
  });

  const isDisabled = disabled || field.state.disabled;

  const [value, setValue] = useControlledState<
    string | null | readonly string[],
    "item-press"
  >({
    defaultValue: defaultValue ?? (multiple === true ? none : null),
    onChange: (next, details) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `multiple` decides the shape of the value, here and in the type.
      onValueChange?.(next as SelectRootValue<TMultiple>, details);
    },
    value: valueProp,
  });

  const known: Record<string, string> =
    items !== undefined && isList(items)
      ? Object.fromEntries(items.map((item) => [item.value, item.label]))
      : { ...items };

  const values = toValues(value);

  const context: SelectContext = {
    disabled: isDisabled,
    fieldProps: field.props,
    invalid: invalid || field.state.invalid,
    labelOf: (item) => known[item] ?? labels[item] ?? item,
    registerLabel: React.useCallback((item: string, label: string) => {
      setLabels((current) =>
        current[item] === label ? current : { ...current, [item]: label }
      );
    }, []),
    select: (item, event) => {
      if (multiple === true) {
        setValue(
          values.includes(item)
            ? values.filter((chosen) => chosen !== item)
            : [...values, item],
          "item-press",
          event
        );
      } else if (setValue(item, "item-press", event)) {
        list.setOpen(false, "item-press", event);
      }
    },
    readOnly,
    values,
  };

  return (
    <popup.Context.Provider value={list}>
      <Context.Provider value={context}>{children}</Context.Provider>
    </popup.Context.Provider>
  );
};

/** Shows the value and opens the list. */
const Trigger = (props: SelectTriggerProps) => {
  const { open, setOpen, triggerRef } = popup.usePopup("Select.Trigger");
  const select = useSelect("Select.Trigger");
  const text = select.values.map(select.labelOf).join(", ");

  return (
    <Part
      as="pressable"
      own={{
        ...select.fieldProps,
        "aria-expanded": open,
        accessibilityValue: text === "" ? undefined : { text },
        collapsable: false,
        disabled: select.disabled,
        onPress: (event: GestureResponderEvent) => {
          setOpen(!open, "trigger-press", event);
        },
        role: "combobox",
      }}
      ownRef={triggerRef}
      props={props}
      state={{
        disabled: select.disabled,
        invalid: select.invalid,
        placeholder: select.values.length === 0,
        readOnly: select.readOnly,
        open,
      }}
    />
  );
};

/** The text of the value: the labels of the chosen options. */
const Value = ({ children, placeholder, ...props }: SelectValueProps) => {
  const { labelOf, values } = useSelect("Select.Value");
  const isEmpty = values.length === 0;
  const text = children?.(values) ?? values.map(labelOf).join(", ");

  return (
    <Part
      as="text"
      props={{ ...props, children: isEmpty ? placeholder : text }}
      state={{ placeholder: isEmpty }}
    />
  );
};

const Portal = ({ contexts = [], ...props }: SelectPortalProps) => (
  <popup.Portal contexts={[Context, ...contexts]} {...props} />
);

const Popup = (props: SelectPopupProps) => (
  <popup.Popup own={{ role: "listbox" }} {...props} />
);

const Item = ({
  disabled: itemDisabled = false,
  value,
  ...props
}: SelectItemProps) => {
  const select = useSelect("Select.Item");
  const disabled = itemDisabled || select.disabled || select.readOnly;
  const selected = select.values.includes(value);

  const context = React.useMemo(
    () => ({ state: { disabled, selected }, value }),
    [disabled, selected, value]
  );

  return (
    <ItemContext.Provider value={context}>
      <Part
        as="pressable"
        own={{
          "aria-selected": selected,
          onPress: (event: GestureResponderEvent) => {
            select.select(value, event);
          },
          role: "option",
          disabled,
        }}
        props={props}
        state={context.state}
      />
    </ItemContext.Provider>
  );
};

/** The label of an option. Plain text also names the value in the trigger from then on. */
const ItemText = (props: SelectItemTextProps) => {
  const { registerLabel } = useSelect("Select.ItemText");
  const { state, value } = useItem("Select.ItemText");
  const { children } = props;

  React.useLayoutEffect(() => {
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- only plain text can name a value; for the rest there is `items`.
    if (typeof children === "string") {
      registerLabel(value, children);
    }
  }, [children, registerLabel, value]);

  return <Part as="text" props={props} state={state} />;
};

const ItemIndicator = ({
  keepMounted = false,
  ...props
}: SelectItemIndicatorProps) => {
  const { state } = useItem("Select.ItemIndicator");

  return state.selected || keepMounted ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

const Group = (props: SelectGroupProps) => (
  <Part as="view" own={{ role: "group" }} props={props} state={{}} />
);

const GroupLabel = (props: SelectGroupLabelProps) => (
  <Part as="text" props={props} state={{}} />
);

const Separator = (props: SelectSeparatorProps) => (
  <Part
    as="view"
    own={{ accessible: false, role: "separator" }}
    props={props}
    state={{}}
  />
);

/** Picks one or more options from a list that opens beside its trigger. */
const Select = {
  Backdrop: popup.Backdrop,
  Positioner: popup.Positioner,
  Group,
  GroupLabel,
  Item,
  ItemIndicator,
  ItemText,
  Popup,
  Portal,
  Root,
  Separator,
  Trigger,
  Value,
};

export { Select };

export { usePositioner as useSelectPositioner } from "#internal/popup";

export type {
  SelectBackdropProps,
  SelectChangeDetails,
  SelectGroupLabelProps,
  SelectGroupProps,
  SelectItemIndicatorProps,
  SelectItemProps,
  SelectItems,
  SelectItemState,
  SelectItemTextProps,
  SelectOption,
  SelectPopupProps,
  SelectPortalProps,
  SelectPositionerProps,
  SelectRootProps,
  SelectRootValue,
  SelectSeparatorProps,
  SelectTriggerProps,
  SelectTriggerState,
  SelectValueChangeDetails,
  SelectValueProps,
};
