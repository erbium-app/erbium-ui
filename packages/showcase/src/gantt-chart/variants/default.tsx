import { GanttChart } from "@erbium/ui/charts/gantt-chart";

const data = [
  {
    id: "plan",
    name: "Plan",
    start: "2026-03-01",
    end: "2026-03-07",
    progress: 1,
  },
  {
    id: "build",
    name: "Build",
    start: "2026-03-08",
    end: "2026-03-22",
    progress: 0.6,
    dependencies: ["plan"],
  },
  {
    id: "ship",
    name: "Ship",
    start: "2026-03-23",
    end: "2026-03-29",
    dependencies: ["build"],
  },
];

export default function GanttChartDefaultExample() {
  return (
    <div className="w-full p-4">
      <GanttChart ariaLabel="Release timeline" data={data} />
    </div>
  );
}
