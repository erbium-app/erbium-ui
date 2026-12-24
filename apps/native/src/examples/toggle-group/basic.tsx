import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui-native/components/toggle-group";

const Example = () => (
  <ToggleGroup
    className="self-center"
    defaultValue={["week"]}
    spacing={0}
    variant="outline"
  >
    <ToggleGroupItem value="day">Day</ToggleGroupItem>
    <ToggleGroupItem value="week">Week</ToggleGroupItem>
    <ToggleGroupItem value="month">Month</ToggleGroupItem>
  </ToggleGroup>
);

export default Example;
