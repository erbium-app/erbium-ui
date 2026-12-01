import { Calendar } from "@erbium/ui/components/calendar";
import * as React from "react";

export default function CalendarExample() {
  const [date, setDate] = React.useState<Date | undefined>(() => new Date());

  return (
    <Calendar
      mode="single"
      selected={date}
      onSelect={setDate}
      captionLayout="dropdown"
    />
  );
}
