import {
  Autocomplete as AutocompletePrimitive,
  AutocompleteContext,
  useAutocompletePopup,
} from "@erbium-ui/react-native/autocomplete";

import {
  ComboboxClear,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
} from "./combobox";
import type { ComboboxInputProps } from "./combobox";
import { PickerDrawer } from "./picker-drawer";
import type { PickerDrawerProps } from "./picker-drawer";

/** A text field with suggestions. The text may be anything; a suggestion only fills it in. */
const Autocomplete = AutocompletePrimitive.Root;

type AutocompletePopupProps = Omit<PickerDrawerProps, "open" | "setOpen">;

/** The drawer with the text field and its suggestions. */
const AutocompletePopup = ({
  contexts = [],
  ...props
}: AutocompletePopupProps) => {
  const { open, setOpen } = useAutocompletePopup();

  return (
    <PickerDrawer
      {...props}
      contexts={[AutocompleteContext, ...contexts]}
      open={open}
      setOpen={setOpen}
    />
  );
};

/** The text field at the top of the drawer. The return key accepts the text. */
const AutocompleteInput = (props: ComboboxInputProps) => (
  <ComboboxInput autoFocus returnKeyType="done" {...props} />
);

export { Autocomplete, AutocompleteInput, AutocompletePopup };

export {
  ComboboxClear as AutocompleteClear,
  ComboboxCollection as AutocompleteCollection,
  ComboboxEmpty as AutocompleteEmpty,
  ComboboxGroup as AutocompleteGroup,
  ComboboxItem as AutocompleteItem,
  ComboboxLabel as AutocompleteGroupLabel,
  ComboboxList as AutocompleteList,
  ComboboxSeparator as AutocompleteSeparator,
  ComboboxStatus as AutocompleteStatus,
  ComboboxTrigger as AutocompleteTrigger,
  ComboboxValue as AutocompleteValue,
};

export { useAutocompleteItems } from "@erbium-ui/react-native/autocomplete";

export type { AutocompletePopupProps };
