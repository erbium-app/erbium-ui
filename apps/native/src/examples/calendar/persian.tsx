import { Calendar } from "@erbium/ui-native/components/calendar";

const Example = () => (
  <Calendar
    defaultValue={new Date(2026, 5, 9)}
    labels={{ next: "ماه بعد", previous: "ماه قبل" }}
    locale="fa-IR"
  />
);

export default Example;
