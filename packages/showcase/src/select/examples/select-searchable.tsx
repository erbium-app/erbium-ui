import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectItem,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";

const countries = [
  { label: "Argentina", value: "ar" },
  { label: "Australia", value: "au" },
  { label: "Brazil", value: "br" },
  { label: "Canada", value: "ca" },
  { label: "France", value: "fr" },
  { label: "Germany", value: "de" },
  { label: "India", value: "in" },
  { label: "Japan", value: "jp" },
  { label: "Mexico", value: "mx" },
  { label: "Netherlands", value: "nl" },
  { label: "Spain", value: "es" },
  { label: "United Kingdom", value: "gb" },
];

export default function SelectSearchableExample() {
  return (
    <Select searchable items={countries}>
      <SelectTrigger className="w-60">
        <SelectValue placeholder="Select a country" />
      </SelectTrigger>
      <SelectContent>
        <SelectSearch aria-label="Filter countries" />
        <SelectEmpty>No countries found.</SelectEmpty>
        <SelectList>
          {countries.map((country) => (
            <SelectItem key={country.value} value={country.value}>
              {country.label}
            </SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  );
}
