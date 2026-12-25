import * as React from "react";

import { useFieldControl } from "#field/index";
import type { ChangeDetails } from "#internal/change-details";
import { useControlledOpen } from "#internal/popup";
import type { PopupChangeDetails, PopupRootProps } from "#internal/popup";
import { useControlledState } from "#internal/use-controlled-state";

import { contains, filterItems, flattenItems, labelOf } from "./core";
import type {
  ComboboxFilter,
  ComboboxGroupItems,
  ComboboxItemValue,
} from "./core";
import {
  Chip,
  ChipRemove,
  Clear,
  Collection,
  Empty,
  Group,
  GroupLabel,
  Input,
  Item,
  ItemIndicator,
  List,
  PickerContext,
  Status,
  Trigger,
  Value,
} from "./parts";
import type {
  ComboboxInputChangeDetails,
  ComboboxInputReason,
  PickerState,
} from "./parts";

/** One item or `null`, or a list with `multiple`. */
type ComboboxRootValue<
  TItem,
  TMultiple extends boolean,
> = TMultiple extends true ? readonly TItem[] : TItem | null;

type ComboboxChangeDetails = PopupChangeDetails;

type ComboboxValueChangeDetails = ChangeDetails<
  "chip-remove-press" | "clear-press" | "item-press"
>;

interface ComboboxRootProps<
  TItem extends ComboboxItemValue,
  TMultiple extends boolean = false,
> extends PopupRootProps {
  /** Marks the first match, which the keyboard's return key then picks. @default false */
  autoHighlight?: boolean | undefined;
  defaultInputValue?: string | undefined;
  defaultValue?: ComboboxRootValue<TItem, TMultiple> | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /**
   * Decides whether an item matches the search. By default its label has to contain the text,
   * whatever the case and accents. `null` shows every item, for a search that runs elsewhere.
   */
  filter?: ComboboxFilter<TItem> | null | undefined;
  /** The search text, when the consumer holds it. */
  inputValue?: string | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  /** Compares an item with the value. By default they have to be the same object or text. */
  isItemEqualToValue?: ((item: TItem, value: TItem) => boolean) | undefined;
  /** The items, or groups of them: any objects with a list of `items`. */
  items?: readonly (ComboboxGroupItems<TItem> | TItem)[] | undefined;
  /** The text of an item. By default its `label`, its `value`, or the item itself. */
  itemToStringLabel?: ((item: TItem) => string) | undefined;
  /** The most items to show at once. */
  limit?: number | undefined;
  /** Lets several items be chosen, and keeps the list open. @default false */
  multiple?: TMultiple | undefined;
  onInputValueChange?:
    | ((value: string, details: ComboboxInputChangeDetails) => void)
    | undefined;
  onValueChange?:
    | ((
        value: ComboboxRootValue<TItem, TMultiple>,
        details: ComboboxValueChangeDetails
      ) => void)
    | undefined;
  /** Shows the value and keeps the list closed. @default false */
  readOnly?: boolean | undefined;
  value?: ComboboxRootValue<TItem, TMultiple> | undefined;
}

/** Holds the value, the search and whether the list is open. Renders no element. */
// oxlint-disable-next-line complexity -- the defaults of its props count as branches.
const Root = <
  TItem extends ComboboxItemValue,
  TMultiple extends boolean = false,
>({
  autoHighlight = false,
  children,
  defaultInputValue = "",
  defaultValue,
  disabled = false,
  filter = contains,
  inputValue,
  invalid = false,
  isItemEqualToValue = Object.is,
  items = [],
  itemToStringLabel = labelOf,
  limit = Number.POSITIVE_INFINITY,
  multiple,
  onInputValueChange,
  onOpenChange,
  onValueChange,
  readOnly = false,
  value: valueProp,
  ...options
}: ComboboxRootProps<TItem, TMultiple>) => {
  const field = useFieldControl();
  const pickHighlighted = React.useRef<(() => void) | null>(null);
  const isMultiple = multiple === true;

  const [query, setQuery] = useControlledState<string, ComboboxInputReason>({
    defaultValue: defaultInputValue,
    onChange: onInputValueChange,
    value: inputValue,
  });

  const popup = useControlledOpen({
    ...options,
    onOpenChange: (open, details) => {
      onOpenChange?.(open, details);

      // Emptied when it opens rather than when it closes: the list would jump on its way out.
      if (open && !details.isCanceled) {
        setQuery("", "input-clear");
      }
    },
  });

  /** The value as a list, whether it holds one item or several. */
  const toList = (
    current: ComboboxRootValue<TItem, TMultiple>
  ): readonly TItem[] => {
    if (current === null) {
      return [];
    }

    // SAFETY: `multiple` decides the shape of the value, here and in its type.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above.
    return isMultiple ? (current as readonly TItem[]) : [current as TItem];
  };

  const [values, setValues] = useControlledState<
    readonly TItem[],
    ComboboxValueChangeDetails["reason"]
  >({
    defaultValue: defaultValue === undefined ? [] : toList(defaultValue),
    onChange: (next, details) => {
      const [only = null] = next;

      onValueChange?.(
        // SAFETY: as in `toList`.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as in `toList`.
        (isMultiple ? next : only) as ComboboxRootValue<TItem, TMultiple>,
        details
      );
    },
    value: valueProp === undefined ? undefined : toList(valueProp),
  });

  const shown = filterItems(items, {
    itemToString: itemToStringLabel,
    filter,
    limit,
    query,
  });

  // oxlint-disable-next-line react-doctor/prefer-module-scope-pure-function -- it needs the root's item type.
  const own = (item: ComboboxItemValue) =>
    // SAFETY: the parts only hand back items this root was given.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a context cannot be generic.
    item as TItem;

  const isSelected = (item: ComboboxItemValue) =>
    values.some((chosen) => isItemEqualToValue(own(item), chosen));

  const without = (item: ComboboxItemValue) =>
    values.filter((chosen) => !isItemEqualToValue(own(item), chosen));

  const select: PickerState["select"] = (item, event) => {
    if (isMultiple) {
      const accepted = setValues(
        isSelected(item) ? without(item) : [...values, own(item)],
        "item-press",
        event
      );

      if (accepted) {
        setQuery("", "item-press");
      }
    } else if (
      isSelected(item) ||
      setValues([own(item)], "item-press", event)
    ) {
      popup.setOpen(false, "item-press", event);
    }
  };

  const context: PickerState = {
    acceptsText: false,
    clear: (event) => {
      if (values.length === 0 || setValues([], "clear-press", event)) {
        setQuery("", "input-clear");
      }
    },
    disabled: disabled || field.state.disabled,
    highlighted:
      autoHighlight && query.trim() !== ""
        ? flattenItems(shown).at(0)
        : undefined,
    invalid: invalid || field.state.invalid,
    items: shown,
    itemToString: (item) => itemToStringLabel(own(item)),
    remove: (item, event) => {
      setValues(without(item), "chip-remove-press", event);
    },
    isSelected,
    pickHighlighted,
    popup,
    query,
    readOnly,
    setQuery: (text, reason) => {
      setQuery(text, reason);
    },
    select,
    values,
  };

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- the value, the search and the list live here, so a render here is a change for every part.
    <PickerContext.Provider value={context}>{children}</PickerContext.Provider>
  );
};

/**
 * Picks one or more items from a list that can be searched. It holds the state; the list opens in
 * a surface of your choice, such as a `Drawer` that takes `open` from `useComboboxPopup`.
 */
const Combobox = {
  Chip,
  ChipRemove,
  Clear,
  Collection,
  Empty,
  Group,
  GroupLabel,
  Input,
  Item,
  ItemIndicator,
  List,
  Root,
  Status,
  Trigger,
  Value,
};

export { Combobox };

export {
  PickerContext as ComboboxContext,
  useComboboxItems,
  useComboboxPopup,
  useComboboxValue,
} from "./parts";

export type {
  ComboboxChangeDetails,
  ComboboxFilter,
  ComboboxGroupItems,
  ComboboxItemValue,
  ComboboxRootProps,
  ComboboxRootValue,
  ComboboxValueChangeDetails,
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
  ComboboxItemIndicatorProps,
  ComboboxItemProps,
  ComboboxItemState,
  ComboboxListProps,
  ComboboxStatusProps,
  ComboboxTriggerProps,
  ComboboxTriggerState,
  ComboboxValueProps,
} from "./parts";
