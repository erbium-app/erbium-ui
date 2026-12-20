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

/** Keys a repeated step by its occurrence, so removing one keeps the others' chips. */
const keyed = (steps: readonly string[]) => {
  const seen = new Map<string, number>();

  return steps.map((step) => {
    const occurrence = seen.get(step) ?? 0;

    seen.set(step, occurrence + 1);

    return { key: `${step}-${occurrence}`, step };
  });
};

export default function TagDuplicatesExample() {
  const tags = useTagCreation({
    allowDuplicates: true,
    blurBehavior: "commit",
    defaultValue: ["lint", "test", "lint"],
  });

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Pipeline steps</FieldLabel>
      <Combobox multiple {...tags.rootProps}>
        <ComboboxChips rejected={tags.rejected}>
          {keyed(tags.value).map(({ key, step }) => (
            <ComboboxChip key={key}>
              <ChipLabel>{step}</ChipLabel>
              <ComboboxChipRemove />
            </ComboboxChip>
          ))}
          <ComboboxChipsInput placeholder="Add step" {...tags.inputProps} />
        </ComboboxChips>
      </Combobox>
      <FieldDescription>
        Steps can repeat. Leaving the field adds what you typed.
      </FieldDescription>
      <output aria-live="polite" className="sr-only">
        {tags.announcement}
      </output>
    </Field>
  );
}
