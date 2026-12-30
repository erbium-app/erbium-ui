import { GaugeChart } from "@erbium/ui/charts/gauge-chart";

export default function GaugeChartLinearExample() {
  return (
    <div className="w-full p-4">
      <GaugeChart
        ariaLabel="Storage utilization"
        value={72}
        orientation="linear"
        height={80}
      />
    </div>
  );
}
