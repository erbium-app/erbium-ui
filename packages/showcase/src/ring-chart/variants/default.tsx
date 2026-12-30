import { RingChart } from "@erbium/ui/charts/ring-chart";

const data = [
  { label: "Design", value: 42, maxValue: 50 },
  { label: "Build", value: 31, maxValue: 50 },
  { label: "Review", value: 17, maxValue: 50 },
];

export default function RingChartDefaultExample() {
  return (
    <div className="w-full p-4">
      <RingChart ariaLabel="Team goals" data={data} />
    </div>
  );
}
