import * as React from "react";

import { contains, filterItems, flattenItems, labelOf } from "#combobox/core";
import type {
  ComboboxFilter,
  ComboboxGroupItems,
  ComboboxItemValue,
} from "#combobox/core";
import {
  Clear,
  Collection,
  Empty,
  Group,
  GroupLabel,
  Input,
  Item,
  List,
  PickerContext,
  Status,
  Trigger,
  Value,
} from "#combobox/parts";
import type { ComboboxInputReason, PickerState } from "#combobox/parts";
import { useFieldControl } from "#field/index";
import type { ChangeDetails } from "#internal/change-details";
import { useControlledOpen } from "#internal/popup";
import type { PopupChangeDetails, PopupRootProps } from "#internal/popup";
import { useControlledState } from "#internal/use-controlled-state";

type AutocompleteChangeDetails = PopupChangeDetails;

type AutocompleteValueChangeDetails = ChangeDetails<ComboboxInputReason>;

interface AutocompleteRootProps<
  TItem extends ComboboxItemValue,
> extends PopupRootProps {
  /** Marks the first match, which the keyboard's return key then picks. @default false */
  autoHighlight?: boolean | undefined;
  defaultValue?: string | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /**
   * Decides whether an item matches the text. By default its label has to contain the text,
   * whatever the case and accents. `null` shows every item, for a search that runs elsewhere.
   */
  filter?: ComboboxFilter<TItem> | null | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  /** The suggestions, or groups of them: any objects with a list of `items`. */
  items?: readonly (ComboboxGroupItems<TItem> | TItem)[] | undefined;
  /** The text of an item. By default its `label`, its `value`, or the item itself. */
  itemToStringValue?: ((item: TItem) => string) | undefined;
  /** The most suggestions to show at once. */
  limit?: number | undefined;
  /** Runs with the text, typed or picked. */
  onValueChange?:
    | ((value: string, details: AutocompleteValueChangeDetails) => void)
    | undefined;
  /** @default false */
  readOnly?: boolean | undefined;
  /** The text, when the consumer holds it. */
  value?: string | undefined;
}

/** Holds the text and whether the suggestions are open. Renders no element. */
const Root = <TItem extends ComboboxItemValue>({
  autoHighlight = false,
  children,
  defaultValue = "",
  disabled = false,
  filter = contains,
  invalid = false,
  items = [],
  itemToStringValue = labelOf,
  limit = Number.POSITIVE_INFINITY,
  onValueChange,
  readOnly = false,
  value: valueProp,
  ...options
}: AutocompleteRootProps<TItem>) => {
  const field = useFieldControl();
  const pickHighlighted = React.useRef<(() => void) | null>(null);
  const popup = useControlledOpen(options);

  const [value, setValue] = useControlledState<string, ComboboxInputReason>({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });

  const shown = filterItems(items, {
    itemToString: itemToStringValue,
    query: value,
    filter,
    limit,
  });

  // oxlint-disable-next-line react-doctor/prefer-module-scope-pure-function -- it needs the root's item type.
  const own = (item: ComboboxItemValue) =>
    // SAFETY: the parts only hand back items this root was given.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a context cannot be generic.
    item as TItem;

  /** The value is text already; a suggestion has a text. */
  const toText = (item: ComboboxItemValue) =>
    item === value ? value : itemToStringValue(own(item));

  const clear = () => {
    setValue("", "input-clear");
  };

  const context: PickerState = {
    acceptsText: true,
    disabled: disabled || field.state.disabled,
    highlighted:
      autoHighlight && value.trim() !== ""
        ? flattenItems(shown).at(0)
        : undefined,
    invalid: invalid || field.state.invalid,
    isSelected: () => false,
    items: shown,
    itemToString: toText,
    query: value,
    remove: clear,
    select: (item, event) => {
      if (setValue(toText(item), "item-press")) {
        popup.setOpen(false, "item-press", event);
      }
    },
    setQuery: (text, reason) => {
      setValue(text, reason);
    },
    values: value === "" ? [] : [value],
    clear,
    pickHighlighted,
    popup,
    readOnly,
  };

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- the value, the search and the list live here, so a render here is a change for every part.
    <PickerContext.Provider value={context}>{children}</PickerContext.Provider>
  );
};

/** A text field with suggestions. The text may be anything; an item only fills it in. */
const Autocomplete = {
  Clear,
  Collection,
  Empty,
  Group,
  GroupLabel,
  Input,
  Item,
  List,
  Root,
  Status,
  Trigger,
  Value,
};

export { Autocomplete };

export {
  PickerContext as AutocompleteContext,
  useComboboxItems as useAutocompleteItems,
  useComboboxPopup as useAutocompletePopup,
} from "#combobox/parts";

export type {
  AutocompleteChangeDetails,
  AutocompleteRootProps,
  AutocompleteValueChangeDetails,
};

export type {
  ComboboxClearProps as AutocompleteClearProps,
  ComboboxCollectionProps as AutocompleteCollectionProps,
  ComboboxEmptyProps as AutocompleteEmptyProps,
  ComboboxGroupLabelProps as AutocompleteGroupLabelProps,
  ComboboxGroupProps as AutocompleteGroupProps,
  ComboboxInputProps as AutocompleteInputProps,
  ComboboxItemProps as AutocompleteItemProps,
  ComboboxListProps as AutocompleteListProps,
  ComboboxStatusProps as AutocompleteStatusProps,
  ComboboxTriggerProps as AutocompleteTriggerProps,
  ComboboxValueProps as AutocompleteValueProps,
} from "#combobox/parts";
