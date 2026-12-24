import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui-native/components/select";

const fruit = [
  { label: "Fig", value: "fig" },
  { label: "Pear", value: "pear" },
];

const vegetables = [
  { label: "Fennel", value: "fennel" },
  { label: "Leek", value: "leek" },
];

const Example = () => (
  <Select items={[...fruit, ...vegetables]}>
    <SelectTrigger aria-label="Ingredient" className="self-center">
      <SelectValue placeholder="Pick an ingredient" />
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        <SelectLabel>Fruit</SelectLabel>
        {fruit.map(({ label, value }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectGroup>
      <SelectSeparator />
      <SelectGroup>
        <SelectLabel>Vegetables</SelectLabel>
        {vegetables.map(({ label, value }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectGroup>
    </SelectContent>
  </Select>
);

export default Example;
