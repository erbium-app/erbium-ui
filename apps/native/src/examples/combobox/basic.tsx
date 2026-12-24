import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@erbium/ui-native/components/combobox";

const cities = [
  "Amsterdam",
  "Berlin",
  "Copenhagen",
  "Istanbul",
  "Lisbon",
  "Mérida",
  "Oslo",
  "Paris",
  "Porto",
  "Rome",
  "Stockholm",
  "Tehran",
  "Vienna",
  "Zürich",
];

const Example = () => (
  <Combobox items={cities}>
    <ComboboxTrigger aria-label="City" showClear>
      <ComboboxValue placeholder="Pick a city" />
    </ComboboxTrigger>
    <ComboboxContent aria-label="Cities">
      <ComboboxInput placeholder="Search cities" />
      <ComboboxEmpty>No city found.</ComboboxEmpty>
      <ComboboxList>
        {(city: string) => (
          <ComboboxItem key={city} value={city}>
            {city}
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
);

export default Example;
