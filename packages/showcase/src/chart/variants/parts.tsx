import { Chart } from "@erbium/ui/charts/chart";

const data = [
  { week: "1", median: 3, low: 1, high: 6 },
  { week: "2", median: 5, low: 3, high: 7 },
  { week: "3", median: 4, low: 2, high: 6 },
  { week: "4", median: 6, low: 4, high: 8 },
];

export default function ChartPartsExample() {
  return (
    <div className="w-full p-4">
      <Chart.Root ariaLabel="Delivery time in days" data={data} index="week">
        <Chart.Plot>
          <Chart.Grid />
          <Chart.Band lower="low" upper="high" />
          <Chart.Line value="median" label="Median" />
          <Chart.XAxis />
          <Chart.YAxis />
          <Chart.Tooltip />
        </Chart.Plot>
        <Chart.Legend />
      </Chart.Root>
    </div>
  );
}
