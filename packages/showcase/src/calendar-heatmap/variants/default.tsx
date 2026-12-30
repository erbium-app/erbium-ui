import { CalendarHeatmap } from "@erbium/ui/charts/calendar-heatmap";

const data = Array.from({ length: 364 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, 4 + i)),
  value: (i * 17 + (i % 11)) % 23,
}));

export default function CalendarHeatmapDefaultExample() {
  return (
    <div className="w-full p-4">
      <CalendarHeatmap ariaLabel="Contributions by date" data={data} />
    </div>
  );
}
