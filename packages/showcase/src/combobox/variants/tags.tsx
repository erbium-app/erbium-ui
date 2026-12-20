import { useTagCreation } from "@erbium-ui/react/tag-creation";
import { ChipLabel } from "@erbium/ui/components/chip";
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsInput,
} from "@erbium/ui/components/combobox";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@erbium/ui/components/field";

export default function TagsExample() {
  const tags = useTagCreation({ defaultValue: ["billing", "eu-west-1"] });

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Environments</FieldLabel>
      <Combobox multiple {...tags.rootProps}>
        <ComboboxChips rejected={tags.rejected}>
          {tags.value.map((tag) => (
            <ComboboxChip key={tag}>
              <ChipLabel>{tag}</ChipLabel>
              <ComboboxChipRemove />
            </ComboboxChip>
          ))}
          <ComboboxChipsInput
            placeholder="Add environment"
            {...tags.inputProps}
          />
        </ComboboxChips>
      </Combobox>
      <FieldDescription>Press Enter or comma to add.</FieldDescription>
      <output aria-live="polite" className="sr-only">
        {tags.announcement}
      </output>
    </Field>
  );
}
