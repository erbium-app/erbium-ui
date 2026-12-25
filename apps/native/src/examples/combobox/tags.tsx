import { Input } from "@erbium-ui/react-native/input";
import { useTagCreation } from "@erbium-ui/react-native/tag-creation";
import { Chip, ChipLabel, ChipRemove } from "@erbium/ui-native/components/chip";
import { ComboboxChips } from "@erbium/ui-native/components/combobox";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@erbium/ui-native/components/field";

const Example = () => {
  const { inputProps, remove, value } = useTagCreation({
    defaultValue: ["billing", "eu-west-1"],
  });

  return (
    <Field>
      <FieldLabel>Environments</FieldLabel>
      <ComboboxChips>
        {value.map((tag) => (
          <Chip key={tag} size="sm" variant="tag-gray">
            <ChipLabel>{tag}</ChipLabel>
            <ChipRemove
              onPress={() => {
                remove(tag);
              }}
            />
          </Chip>
        ))}
        <Input
          {...inputProps}
          autoCapitalize="none"
          className="min-w-24 grow px-1.5 py-0 text-field text-foreground"
          placeholder="Add environment"
          placeholderTextColorClassName="accent-muted-foreground"
        />
      </ComboboxChips>
      <FieldDescription>Press return or type a comma to add.</FieldDescription>
    </Field>
  );
};

export default Example;
