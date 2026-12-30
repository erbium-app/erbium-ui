import { RadialChart } from "@erbium/ui/charts/radial-chart";

const data = Array.from({ length: 24 }, (_, i) => ({
  hour: String(i),
  count: 25 + Math.round(18 * Math.cos(i / 4)),
}));

export default function RadialChartRingsExample() {
  return (
    <div className="w-full p-4">
      <RadialChart
        ariaLabel="Hourly requests"
        data={data}
        index="hour"
        series={[{ key: "count", label: "Requests" }]}
        variant="rings"
      />
    </div>
  );
}
