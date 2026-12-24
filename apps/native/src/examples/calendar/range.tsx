import { Calendar } from "@erbium/ui-native/components/calendar";

const Example = () => (
  <Calendar
    defaultValue={{ from: new Date(2026, 5, 9), to: new Date(2026, 5, 18) }}
    mode="range"
    showOutsideDays={false}
  />
);

export default Example;
