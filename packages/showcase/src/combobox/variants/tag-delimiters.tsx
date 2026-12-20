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

// Topics are lowercase words without a leading #, so "#React" and "react" are one tag.
const toTopic = (text: string) => text.trim().replace(/^#+/u, "").toLowerCase();

export default function TagDelimitersExample() {
  const tags = useTagCreation({
    delimiters: [",", ";", " "],
    normalize: toTopic,
  });

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Topics</FieldLabel>
      <Combobox multiple {...tags.rootProps}>
        <ComboboxChips rejected={tags.rejected}>
          {tags.value.map((tag) => (
            <ComboboxChip key={tag}>
              <ChipLabel>#{tag}</ChipLabel>
              <ComboboxChipRemove />
            </ComboboxChip>
          ))}
          <ComboboxChipsInput placeholder="#design" {...tags.inputProps} />
        </ComboboxChips>
      </Combobox>
      <FieldDescription>
        A space, comma, or semicolon adds a topic. Paste a list to add several.
      </FieldDescription>
      <output aria-live="polite" className="sr-only">
        {tags.announcement}
      </output>
    </Field>
  );
}
