import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerTrigger,
} from "@erbium/ui-native/components/date-picker";

const Example = () => (
  <DatePicker mode="range">
    <DatePickerTrigger aria-label="Stay" placeholder="Pick your stay" />
    <DatePickerContent aria-label="Stay">
      <DatePickerCalendar />
    </DatePickerContent>
  </DatePicker>
);

export default Example;
