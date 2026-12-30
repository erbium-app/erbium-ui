import { Chart } from "@erbium/ui/charts/chart";
import { LineChart } from "@erbium/ui/charts/line-chart";

const data = Array.from({ length: 28 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 1, i + 1)),
  orders: 90 + Math.round(20 * Math.sin(i / 3)) + i,
}));

const series = [{ key: "orders", label: "Orders" }] as const;

export default function LineChartDatesExample() {
  return (
    <div className="w-full p-4">
      <LineChart
        ariaLabel="February orders"
        data={data}
        index="date"
        series={series}
      >
        <Chart.Weekends />
        <Chart.Deadline date={new Date(Date.UTC(2026, 1, 24))} />
        <Chart.Callout
          x={new Date(Date.UTC(2026, 1, 16))}
          dataKey="orders"
          label="Release"
        />
      </LineChart>
    </div>
  );
}
