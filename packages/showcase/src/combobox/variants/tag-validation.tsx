import { useTagCreation } from "@erbium-ui/react/tag-creation";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  useComboboxAnchor,
} from "@erbium/ui/components/combobox";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@erbium/ui/components/field";
import { shake } from "@erbium/ui/lib/shake";

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u;

const MAX_INVITES = 5;

export default function TagValidationExample() {
  const field = useComboboxAnchor();

  const tags = useTagCreation({
    defaultValue: ["noor@example.com"],
    delimiters: [",", " "],
    max: MAX_INVITES,
    normalize: (text) => text.trim().toLowerCase(),
    onReject: () => {
      shake(field.current);
    },
    validate: (tag) => EMAIL.test(tag),
  });

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Invite by email</FieldLabel>
      <Combobox multiple {...tags.rootProps}>
        <ComboboxChips ref={field}>
          {tags.value.map((tag) => (
            <ComboboxChip key={tag}>{tag}</ComboboxChip>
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
