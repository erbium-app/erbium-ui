import { Calendar } from "@erbium/ui/components/calendar";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  showOutsideDays: boolean;
  showWeekNumber: boolean;
  fixedWeeks: boolean;
  numberOfMonths: number;
  weekStartsOn: NonNullable<ComponentProps<typeof Calendar>["weekStartsOn"]>;
  captionLayout: NonNullable<ComponentProps<typeof Calendar>["captionLayout"]>;
}

export const defaultProps = {
  captionLayout: "label",
  fixedWeeks: false,
  numberOfMonths: 1,
  showOutsideDays: true,
  showWeekNumber: false,
  weekStartsOn: 0,
} satisfies PlaygroundProps;

export default function CalendarPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Calendar
      mode="single"
      showOutsideDays={args.showOutsideDays}
      showWeekNumber={args.showWeekNumber}
      fixedWeeks={args.fixedWeeks}
      numberOfMonths={args.numberOfMonths}
      weekStartsOn={args.weekStartsOn}
      captionLayout={args.captionLayout}
    />
  );
}
