import { ScrollArea } from "@erbium/ui-native/components/scroll-area";
import { Text } from "@erbium/ui-native/components/text";

const cities = [
  "Amsterdam",
  "Athens",
  "Berlin",
  "Brussels",
  "Copenhagen",
  "Dublin",
  "Helsinki",
  "Lisbon",
  "Madrid",
  "Oslo",
  "Paris",
  "Rome",
  "Vienna",
];

const Example = () => (
  <ScrollArea className="h-56" contentClassName="gap-group">
    {cities.map((city) => (
      <Text key={city}>{city}</Text>
    ))}
  </ScrollArea>
);

export default Example;
