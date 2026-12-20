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

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u;

const MAX_INVITES = 5;

export default function TagValidationExample() {
  const tags = useTagCreation({
    defaultValue: ["noor@example.com"],
    delimiters: [",", " "],
    max: MAX_INVITES,
    normalize: (text) => text.trim().toLowerCase(),
    validate: (tag) => EMAIL.test(tag),
  });

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Invite by email</FieldLabel>
      <Combobox multiple {...tags.rootProps}>
        <ComboboxChips rejected={tags.rejected}>
          {tags.value.map((tag) => (
            <ComboboxChip key={tag}>
              <ChipLabel>{tag}</ChipLabel>
              <ComboboxChipRemove />
            </ComboboxChip>
          ))}
          <ComboboxChipsInput
            placeholder={tags.full ? undefined : "name@company.com"}
            {...tags.inputProps}
          />
        </ComboboxChips>
      </Combobox>
      <FieldDescription>
        {tags.value.length} of {MAX_INVITES} invites.
      </FieldDescription>
      <output aria-live="polite" className="sr-only">
        {tags.announcement}
      </output>
    </Field>
  );
}
