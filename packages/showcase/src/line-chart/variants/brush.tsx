import { Chart } from "@erbium/ui/charts/chart";
import { LineChart } from "@erbium/ui/charts/line-chart";
import { useState } from "react";

const data = Array.from({ length: 28 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 1, i + 1)),
  orders: 90 + Math.round(20 * Math.sin(i / 3)) + i,
}));

const series = [{ key: "orders", label: "Orders" }] as const;

export default function LineChartBrushExample() {
  const [range, setRange] = useState<[Date, Date]>();

  return (
    <div className="flex w-full flex-col gap-group p-4">
      <LineChart
        ariaLabel="Selected orders"
        data={data}
        index="date"
        series={series}
        range={range}
      />
      <LineChart
        ariaLabel="Select a date range"
        data={data}
        index="date"
        series={series}
        height={110}
        axis={false}
        tooltip={false}
      >
        <Chart.Brush
          onSelectionChange={(next) => {
            setRange(next === null ? undefined : [next.start, next.end]);
          }}
        />
      </LineChart>
    </div>
  );
}
