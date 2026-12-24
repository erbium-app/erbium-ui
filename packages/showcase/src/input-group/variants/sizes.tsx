import { Field, FieldGroup, FieldLabel } from "@erbium/ui/components/field";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@erbium/ui/components/input-group";

const sizes = [
  { icon: false, label: "Extra small", size: "xs" },
  { icon: false, label: "Small", size: "sm" },
  { icon: true, label: "Icon extra small", size: "icon-xs" },
  { icon: true, label: "Icon small", size: "icon-sm" },
] as const;

export default function InputGroupSizesExample() {
  return (
    <FieldGroup className="grid w-full max-w-xl gap-related sm:grid-cols-2">
      {sizes.map(({ icon, label, size }) => {
        const id = `input-group-${size}`;

        return (
          <Field key={size}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <InputGroup>
              <InputGroupInput id={id} placeholder="Search" />
              <InputGroupAddon align="inline-end">
                {icon ? (
                  <InputGroupButton aria-label={`${label} action`} size={size}>
                    <Icon name="plus" />
                  </InputGroupButton>
                ) : (
                  <InputGroupButton size={size}>Go</InputGroupButton>
                )}
              </InputGroupAddon>
            </InputGroup>
          </Field>
        );
      })}
    </FieldGroup>
  );
}
