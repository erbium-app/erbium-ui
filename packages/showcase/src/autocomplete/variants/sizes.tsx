import {
  Autocomplete,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
} from "@erbium/ui/components/autocomplete";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { useId } from "react";

const items = [
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Orange", value: "orange" },
  { label: "Grape", value: "grape" },
];

const sizes = [
  { label: "Small", size: "sm" },
  { label: "Default", size: "default" },
  { label: "Large", size: "lg" },
] as const;

type AutocompleteSize = (typeof sizes)[number]["size"];

const SizedAutocomplete = ({
  label,
  size,
}: {
  label: string;
  size: AutocompleteSize;
}) => {
  const id = useId();

  return (
    <Autocomplete items={items}>
      <Field className="w-64 items-start">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <AutocompleteInput id={id} placeholder="Search fruits…" size={size} />
      </Field>
      <AutocompletePopup>
        <AutocompleteEmpty>No fruits found.</AutocompleteEmpty>
        <AutocompleteList>
          {(item: (typeof items)[number]) => (
            <AutocompleteItem key={item.value} value={item}>
              {item.label}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompletePopup>
    </Autocomplete>
  );
};

export default function AutocompleteSizesExample() {
  return (
    <div className="flex flex-col gap-related">
      {sizes.map(({ label, size }) => (
        <SizedAutocomplete key={size} label={label} size={size} />
      ))}
    </div>
  );
}
