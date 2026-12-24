import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerTrigger,
} from "@erbium/ui/components/date-picker";
import { Field, FieldLabel } from "@erbium/ui/components/field";

const sizes = [
  { label: "Small", size: "sm" },
  { label: "Default", size: "default" },
] as const;

export default function DatePickerSizesExample() {
  return (
    <div className="flex flex-wrap items-end gap-section">
      {sizes.map(({ label, size }) => {
        const id = `date-picker-${size}`;

        return (
          <Field key={size} className="w-56">
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <DatePicker
              defaultValue={new Date(2026, 10, 9)}
              formatOptions={{ dateStyle: "long" }}
            >
              <DatePickerTrigger className="w-full" id={id} size={size} />
              <DatePickerContent>
                <DatePickerCalendar />
              </DatePickerContent>
            </DatePicker>
          </Field>
        );
      })}
    </div>
  );
}
