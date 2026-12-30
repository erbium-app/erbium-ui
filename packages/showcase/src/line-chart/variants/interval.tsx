import { LineChart } from "@erbium/ui/charts/line-chart";

const data = [
  { month: "Jan", sales: 52, goal: 60, low: 45, high: 72 },
  { month: "Feb", sales: 78, goal: 65, low: 64, high: 84 },
  { month: "Mar", sales: 62, goal: 70, low: 52, high: 78 },
  { month: "Apr", sales: 86, goal: 75, low: 70, high: 96 },
  { month: "May", sales: 90, goal: 80, low: 79, high: 105 },
];

export default function LineChartIntervalExample() {
  return (
    <div className="w-full p-4">
      <LineChart
        ariaLabel="Monthly orders"
        data={data}
        index="month"
        series={[{ key: "sales", label: "Orders" }]}
        band={{ lower: "low", upper: "high" }}
        background="dots"
      />
    </div>
  );
}
