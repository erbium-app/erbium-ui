import { BarChart } from "@erbium/ui/charts/bar-chart";

import { devices, shortMonth, visitors } from "#bar-chart/examples/data";

export default function BarChartStackedExample() {
  return (
    <div className="w-full p-4">
      <BarChart
        ariaLabel="Visitors by month, stacked by device"
        data={visitors}
        index="month"
        indexFormat={shortMonth}
        series={devices}
        stacked
        initialWidth={640}
      />
    </div>
  );
}
