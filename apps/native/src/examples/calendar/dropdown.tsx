import { Calendar } from "@erbium/ui-native/components/calendar";

const Example = () => (
  <Calendar
    captionLayout="dropdown"
    defaultMonth={new Date(1996, 4, 1)}
    endMonth={new Date(2026, 11, 1)}
    startMonth={new Date(1940, 0, 1)}
  />
);

export default Example;
