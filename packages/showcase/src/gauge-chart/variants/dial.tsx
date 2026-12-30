import { GaugeChart } from "@erbium/ui/charts/gauge-chart";

export default function GaugeChartDialExample() {
  return (
    <div className="w-full p-4">
      <GaugeChart
        ariaLabel="Storage utilization"
        value={72}
        variant="dial"
        zones={[
          { from: 0, to: 70, label: "Normal", color: "var(--chart-1)" },
          { from: 70, to: 100, label: "High", color: "var(--chart-4)" },
        ]}
      />
    </div>
  );
}
