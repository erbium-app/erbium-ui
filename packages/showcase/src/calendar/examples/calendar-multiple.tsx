import { Calendar } from "@erbium/ui/components/calendar";
import * as React from "react";

export default function CalendarMultipleExample() {
  const [dates, setDates] = React.useState<Date[] | undefined>(() => {
    const year = new Date().getFullYear();

    return [new Date(year, 5, 9), new Date(year, 5, 12), new Date(year, 5, 18)];
  });

  return (
    <Calendar
      mode="multiple"
      defaultMonth={dates?.[0]}
      selected={dates}
      onSelect={setDates}
      max={5}
    />
  );
}
