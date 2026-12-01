import { Calendar } from "@erbium/ui/components/calendar";
import { Card } from "@erbium/ui/components/card";
import * as React from "react";

export default function CalendarBookedDatesExample() {
  const [booking, setBooking] = React.useState<{
    year: number;
    date: Date | undefined;
  }>(() => {
    const year = new Date().getFullYear();

    return { year, date: new Date(year, 0, 6) };
  });

  // Fifteen nights from January 12 are already booked.
  const bookedDates = Array.from(
    { length: 15 },
    (_, i) => new Date(booking.year, 0, 12 + i)
  );

  return (
    <Card className="mx-auto w-fit p-0">
      <Calendar
        mode="single"
        defaultMonth={booking.date}
        selected={booking.date}
        onSelect={(date) => {
          setBooking((current) => ({ ...current, date }));
        }}
        disabled={bookedDates}
      />
    </Card>
  );
}
