import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { useFieldControl } from "#field/index";
import { Input as InputPrimitive } from "#input/index";
import type { InputProps } from "#input/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import type { PopupContext, PopupState } from "#internal/popup";
import { useStableCallback } from "#internal/use-stable-callback";

import type { ComboboxItemValue } from "./core";

type ComboboxInputReason = "input-change" | "input-clear" | "item-press";

type ComboboxInputChangeDetails = ChangeDetails<ComboboxInputReason>;

/** What the parts share. */
interface PickerContext {
  /** Whether typed text is a value of its own, which the return key then accepts. */
  acceptsText: boolean;
  clear: (event: GestureResponderEvent) => void;
  disabled: boolean;
  /** The first match, which the keyboard's return key picks. */
  highlighted: ComboboxItemValue | undefined;
  invalid: boolean;
  isSelected: (item: ComboboxItemValue) => boolean;
  items: readonly ComboboxItemValue[];
  itemToString: (item: ComboboxItemValue) => string;
  /** Picks the highlighted item. Its row fills this in while it is mounted. */
  pickHighlighted: React.RefObject<(() => void) | null>;
  popup: PopupContext;
  query: string;
  readOnly: boolean;
  remove: (item: ComboboxItemValue, event: GestureResponderEvent) => void;
  select: (item: ComboboxItemValue, event?: GestureResponderEvent) => void;
  setQuery: (query: string, reason: ComboboxInputReason) => void;
  /** The chosen items. */
  values: readonly ComboboxItemValue[];
}

const [Context, usePicker] = createPartContext<PickerContext>("Combobox.Root");

/** Gives the items back the type the consumer has for them. */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- the consumer names the type of its own items.
const typed = <TItem extends ComboboxItemValue>(
  items: readonly ComboboxItemValue[]
) =>
  // SAFETY: these are the items the consumer gave the root, and the part names the same type.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a context cannot be generic.
  items as readonly TItem[];

const [ItemContext, useItem] =
  createPartContext<ComboboxItemState>("Combobox.Item");

const [ChipContext, useChip] = createPartContext<{ item: ComboboxItemValue }>(
  "Combobox.Chip"
);

const GroupContext = React.createContext<readonly ComboboxItemValue[] | null>(
  null
);

interface ComboboxTriggerState extends PopupState {
  disabled: boolean;
  invalid: boolean;
  placeholder: boolean;
  readOnly: boolean;
}

interface ComboboxItemState extends StateValues {
  disabled: boolean;
  highlighted: boolean;
  selected: boolean;
}

type ComboboxTriggerProps = Omit<
  PressablePartProps<ComboboxTriggerState>,
  "disabled"
>;

/** Shows the value and opens the list. */
const Trigger = (props: ComboboxTriggerProps) => {
  const picker = usePicker("Combobox.Trigger");
  const { open, setOpen, triggerRef } = picker.popup;
  const text = picker.values.map(picker.itemToString).join(", ");

  const field = useFieldControl(() => {
    if (!picker.disabled) {
      setOpen(true, "trigger-press");
    }
  });

  return (
    <Part
      as="pressable"
      own={{
        ...field.props,
        "aria-expanded": open,
        accessibilityValue: text === "" ? undefined : { text },
        collapsable: false,
        disabled: picker.disabled,
        onPress: (event: GestureResponderEvent) => {
          setOpen(!open, "trigger-press", event);
        },
        role: "combobox",
      }}
      ownRef={triggerRef}
      props={props}
      state={{
        disabled: picker.disabled,
        invalid: picker.invalid,
        placeholder: picker.values.length === 0,
        readOnly: picker.readOnly,
        open,
      }}
    />
  );
};

interface ComboboxValueProps<
  TItem extends ComboboxItemValue = ComboboxItemValue,
> extends Omit<TextPartProps<{ placeholder: boolean }>, "children"> {
  /** Builds the text from the chosen items. By default their labels, joined by commas. */
  children?: ((items: readonly TItem[]) => React.ReactNode) | undefined;
  /** Shows while nothing is chosen. */
  placeholder?: React.ReactNode;
}

/** The labels of the chosen items. */
const Value = <TItem extends ComboboxItemValue>({
  children,
  placeholder,
  ...props
}: ComboboxValueProps<TItem>) => {
  const { itemToString, values } = usePicker("Combobox.Value");
  const isEmpty = values.length === 0;

  const content =
    children?.(typed<TItem>(values)) ?? values.map(itemToString).join(", ");

  return (
    <Part
      as="text"
      props={{ ...props, children: isEmpty ? placeholder : content }}
      state={{ placeholder: isEmpty }}
    />
  );
};

type ComboboxInputProps = Omit<
  InputProps,
  "defaultValue" | "onValueChange" | "value"
>;

/** The search field. The keyboard's return key picks the highlighted item. */
const Input = (props: ComboboxInputProps) => {
  const picker = usePicker("Combobox.Input");

  return (
    <InputPrimitive
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect={false}
      returnKeyType={picker.highlighted === undefined ? "search" : "done"}
      role="searchbox"
      {...props}
      disabled={picker.disabled || props.disabled}
      readOnly={picker.readOnly ? true : props.readOnly}
      onSubmitEditing={(event) => {
        props.onSubmitEditing?.(event);

        if (picker.pickHighlighted.current !== null) {
          picker.pickHighlighted.current();
        } else if (picker.acceptsText) {
          picker.popup.setOpen(false, "close-press");
        }
      }}
      onValueChange={(text) => {
        picker.setQuery(text, "input-change");
      }}
      value={picker.query}
    />
  );
};

type ComboboxClearProps = Omit<
  PressablePartProps<{ disabled: boolean }>,
  "disabled"
>;

/** Empties the value and the search. Renders nothing while both are empty. */
const Clear = (props: ComboboxClearProps) => {
  const { clear, disabled, query, readOnly, values } =
    usePicker("Combobox.Clear");

  if ((values.length === 0 && query === "") || readOnly) {
    return null;
  }

  return (
    <Part
      as="pressable"
      own={{ disabled, onPress: clear, role: "button" }}
      props={props}
      state={{ disabled }}
    />
  );
};

type RenderItem<TItem> = (item: TItem, index: number) => React.ReactNode;

interface ComboboxListProps<
  TItem extends ComboboxItemValue = ComboboxItemValue,
> extends Omit<ViewPartProps<{ empty: boolean }>, "children"> {
  /** The rows, or a function that renders each match, or each group of matches. */
  children?: React.ReactNode | RenderItem<TItem>;
}

/** Holds the options. */
const List = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  children,
  ...props
}: ComboboxListProps<TItem>) => {
  const { items } = usePicker("Combobox.List");

  return (
    <Part
      as="view"
      own={{ role: "listbox" }}
      props={{
        ...props,
        children:
          // oxlint-disable-next-line anti-slop/no-runtime-typeof -- children are rows or a function that renders them, as in Base UI.
          typeof children === "function"
            ? typed<TItem>(items).map(children)
            : children,
      }}
      state={{ empty: items.length === 0 }}
    />
  );
};

interface ComboboxItemProps<
  TItem extends ComboboxItemValue = ComboboxItemValue,
> extends Omit<PressablePartProps<ComboboxItemState>, "disabled"> {
  /** @default false */
  disabled?: boolean | undefined;
  /** Runs when the item is picked, by a press or with the keyboard's return key. */
  onSelect?: (() => void) | undefined;
  /** The item this row picks. */
  value: TItem;
}

const Item = <TItem extends ComboboxItemValue>({
  disabled: itemDisabled = false,
  onSelect,
  value,
  ...props
}: ComboboxItemProps<TItem>) => {
  const picker = usePicker("Combobox.Item");
  const disabled = itemDisabled || picker.disabled || picker.readOnly;
  const selected = picker.isSelected(value);
  const highlighted = !disabled && Object.is(picker.highlighted, value);
  const { pickHighlighted } = picker;

  const pick = useStableCallback((event?: GestureResponderEvent) => {
    onSelect?.();
    picker.select(value, event);
  });

  React.useEffect(() => {
    if (!highlighted) {
      return;
    }

    // oxlint-disable-next-line react/immutability -- the root shares this ref so the search field can pick the row.
    pickHighlighted.current = () => {
      pick();
    };

    return () => {
      pickHighlighted.current = null;
    };
  }, [highlighted, pick, pickHighlighted]);

  const state = React.useMemo(
    () => ({ disabled, highlighted, selected }),
    [disabled, highlighted, selected]
  );

  return (
    <ItemContext.Provider value={state}>
      <Part
        as="pressable"
        own={{
          "aria-selected": selected,
          onPress: pick,
          role: "option",
          disabled,
        }}
        props={props}
        state={state}
      />
    </ItemContext.Provider>
  );
};

interface ComboboxItemIndicatorProps extends ViewPartProps<ComboboxItemState> {
  /** Keeps the mark mounted while the item is not chosen. @default false */
  keepMounted?: boolean | undefined;
}

const ItemIndicator = ({
  keepMounted = false,
  ...props
}: ComboboxItemIndicatorProps) => {
  const state = useItem("Combobox.ItemIndicator");

  return state.selected || keepMounted ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

interface ComboboxGroupProps extends ViewPartProps {
  /** The group's items, for a `Collection` inside it. */
  items?: readonly ComboboxItemValue[] | undefined;
}

const Group = ({ items, ...props }: ComboboxGroupProps) => (
  <GroupContext.Provider value={items ?? null}>
    <Part as="view" own={{ role: "group" }} props={props} state={{}} />
  </GroupContext.Provider>
);

type ComboboxGroupLabelProps = TextPartProps;

const GroupLabel = (props: ComboboxGroupLabelProps) => (
  <Part as="text" props={props} state={{}} />
);

interface ComboboxCollectionProps<
  TItem extends ComboboxItemValue = ComboboxItemValue,
> {
  /** Renders one item. Give what it returns a `key`. */
  children: RenderItem<TItem>;
}

/** Renders each item of the group around it, or each match. Renders no element of its own. */
const Collection = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  children,
}: ComboboxCollectionProps<TItem>) => {
  const { items } = usePicker("Combobox.Collection");

  return typed<TItem>(React.useContext(GroupContext) ?? items).map(children);
};

type ComboboxEmptyProps = TextPartProps;

/** Shows when nothing matches. */
const Empty = (props: ComboboxEmptyProps) =>
  usePicker("Combobox.Empty").items.length === 0 ? (
    <Part as="text" own={{ "aria-live": "polite" }} props={props} state={{}} />
  ) : null;

type ComboboxStatusProps = TextPartProps;

/** Tells screen readers about a search that runs elsewhere, such as "Searching…". */
const Status = (props: ComboboxStatusProps) => (
  <Part
    as="text"
    own={{ "aria-live": "polite", role: "status" }}
    props={props}
    state={{}}
  />
);

interface ComboboxChipProps<
  TItem extends ComboboxItemValue = ComboboxItemValue,
> extends ViewPartProps {
  /** The chosen item the chip stands for. */
  value: TItem;
}

const Chip = <TItem extends ComboboxItemValue>({
  value,
  ...props
}: ComboboxChipProps<TItem>) => {
  const context = React.useMemo(() => ({ item: value }), [value]);

  return (
    <ChipContext.Provider value={context}>
      <Part as="view" props={props} state={{}} />
    </ChipContext.Provider>
  );
};

type ComboboxChipRemoveProps = Omit<
  PressablePartProps<{ disabled: boolean }>,
  "disabled"
>;

/** Lets the item of its chip go. */
const ChipRemove = (props: ComboboxChipRemoveProps) => {
  const picker = usePicker("Combobox.ChipRemove");
  const { item } = useChip("Combobox.ChipRemove");
  const disabled = picker.disabled || picker.readOnly;

  return (
    <Part
      as="pressable"
      own={{
        onPress: (event: GestureResponderEvent) => {
          picker.remove(item, event);
        },
        role: "button",
        disabled,
      }}
      props={props}
      state={{ disabled }}
    />
  );
};

/** The items that match the search: rows, or groups with their `items`. */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- the consumer names the type of its own items.
const useComboboxItems = <TItem extends ComboboxItemValue>() =>
  typed<TItem>(usePicker("useComboboxItems").items);

/** The chosen items. */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- the consumer names the type of its own items.
const useComboboxValue = <TItem extends ComboboxItemValue>() =>
  typed<TItem>(usePicker("useComboboxValue").values);

/** The popup's state and the search text, for the surface the list opens in. */
const useComboboxPopup = () => {
  const { popup, query } = usePicker("useComboboxPopup");

  return { open: popup.open, query, setOpen: popup.setOpen };
};

export {
  Chip,
  ChipRemove,
  Clear,
  Collection,
  Context as PickerContext,
  Empty,
  Group,
  GroupLabel,
  Input,
  Item,
  ItemIndicator,
  List,
  Status,
  Trigger,
  useComboboxItems,
  useComboboxPopup,
  useComboboxValue,
  Value,
};

export type {
  ComboboxChipProps,
  ComboboxChipRemoveProps,
  ComboboxClearProps,
  ComboboxCollectionProps,
  ComboboxEmptyProps,
  ComboboxGroupLabelProps,
  ComboboxGroupProps,
  ComboboxInputChangeDetails,
  ComboboxInputProps,
  ComboboxInputReason,
  ComboboxItemIndicatorProps,
  ComboboxItemProps,
  ComboboxItemState,
  ComboboxListProps,
  ComboboxStatusProps,
  ComboboxTriggerProps,
  ComboboxTriggerState,
  ComboboxValueProps,
  PickerContext as PickerState,
};
