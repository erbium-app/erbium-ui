import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerTrigger,
} from "@erbium/ui-native/components/date-picker";
import { Field, FieldLabel } from "@erbium/ui-native/components/field";

const Example = () => (
  <Field>
    <FieldLabel>Departure</FieldLabel>
    <DatePicker>
      <DatePickerTrigger />
      <DatePickerContent aria-label="Departure">
        <DatePickerCalendar />
      </DatePickerContent>
    </DatePicker>
  </Field>
);

export default Example;
