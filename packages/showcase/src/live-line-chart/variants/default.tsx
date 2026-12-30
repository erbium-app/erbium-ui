import { LiveLineChart } from "@erbium/ui/charts/live-line-chart";

const data = Array.from({ length: 31 }, (_, i) => ({
  time: Math.floor(Date.now() / 1000) - 30 + i,
  value: 30 + Math.round(9 * Math.cos(i / 2)),
}));

export default function LiveLineChartDefaultExample() {
  return (
    <div className="w-full p-4">
      <LiveLineChart ariaLabel="Requests per second" data={data} paused />
    </div>
  );
}
