import {
  FieldContent,
  FieldDescription,
  FieldItem,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import {
  RadioGroup,
  RadioGroupItem,
} from "@erbium/ui-native/components/radio-group";

const options = [
  { description: "Three to five days", label: "Standard", value: "standard" },
  { description: "Tomorrow before noon", label: "Express", value: "express" },
];

const Example = () => (
  <RadioGroup aria-label="Delivery" defaultValue="standard">
    {options.map(({ description, label, value }) => (
      <FieldItem key={value} orientation="horizontal" variant="card">
        <FieldContent>
          <FieldLabel>{label}</FieldLabel>
          <FieldDescription>{description}</FieldDescription>
        </FieldContent>
        <RadioGroupItem value={value} />
      </FieldItem>
    ))}
  </RadioGroup>
);

export default Example;
