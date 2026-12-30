import { GaugeChart } from "@erbium/ui/charts/gauge-chart";

export default function GaugeChartProgressExample() {
  return (
    <div className="w-full p-4">
      <GaugeChart
        ariaLabel="Storage utilization"
        value={72}
        variant="progress"
      />
    </div>
  );
}
