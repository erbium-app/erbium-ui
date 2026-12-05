import { useTagCreation } from "@erbium-ui/react/tag-creation";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from "@erbium/ui/components/combobox";
import { Field, FieldLabel } from "@erbium/ui/components/field";

const labels = ["Bug", "Design", "Documentation", "Feature", "Performance"];

export default function TagSuggestionsExample() {
  const anchor = useComboboxAnchor();
  const tags = useTagCreation({ defaultValue: ["Design"] });
  const draft = tags.inputValue.trim();

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Labels</FieldLabel>
      <Combobox multiple autoHighlight items={labels} {...tags.rootProps}>
        <ComboboxChips ref={anchor}>
          {tags.value.map((tag) => (
            <ComboboxChip key={tag}>{tag}</ComboboxChip>
          ))}
          <ComboboxChipsInput placeholder="Add label" {...tags.inputProps} />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>
            {draft === ""
              ? "No labels left."
              : `Press Enter to add “${draft}”.`}
          </ComboboxEmpty>
          <ComboboxList>
            {(label: string) => (
              <ComboboxItem key={label} value={label}>
                {label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <output aria-live="polite" className="sr-only">
        {tags.announcement}
      </output>
    </Field>
  );
}
