import { BoxPlotChart } from "@erbium/ui/charts/box-plot-chart";

const data = [
  {
    label: "East",
    values: [10, 13, 14, 15, 16, 19, 20, 20, 22, 25, 32, 55],
    comparison: [12, 23, 29, 30, 31, 34, 36],
  },
  {
    label: "West",
    values: [10, 18, 19, 21, 24, 32, 33, 35, 38, 39, 42],
    comparison: [11, 13, 14, 16, 18, 20, 28],
  },
];

export default function BoxPlotChartHorizontalExample() {
  return (
    <div className="w-full p-4">
      <BoxPlotChart
        ariaLabel="Delivery times by region"
        data={data}
        orientation="horizontal"
      />
    </div>
  );
}
