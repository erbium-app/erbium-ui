import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui-native/components/select";

const cities = [
  { label: "Berlin", value: "berlin" },
  { label: "Lisbon", value: "lisbon" },
  { label: "Tehran", value: "tehran" },
];

const Example = () => (
  <Select defaultValue="berlin" items={cities}>
    <SelectTrigger aria-label="City" className="self-center">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {cities.map(({ label, value }) => (
        <SelectItem key={value} value={value}>
          {label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

export default Example;
