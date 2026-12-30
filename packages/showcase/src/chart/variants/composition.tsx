import { ComposedChart } from "@erbium/ui/charts/composed-chart";

const revenue = [
  { month: "Jan", sales: 186, target: 240 },
  { month: "Feb", sales: 305, target: 240 },
  { month: "Mar", sales: 237, target: 240 },
  { month: "Apr", sales: 173, target: 240 },
  { month: "May", sales: 209, target: 240 },
  { month: "Jun", sales: 264, target: 240 },
];

export default function ChartCompositionExample() {
  return (
    <div className="w-full p-4">
      <ComposedChart
        ariaLabel="Monthly revenue against a target of 240"
        data={revenue}
        index="month"
        series={[
          { key: "sales", label: "Revenue", mark: "bar" },
          { key: "target", label: "Target", mark: "line" },
        ]}
      />
    </div>
  );
}
