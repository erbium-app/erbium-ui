import { FunnelChart } from "@erbium/ui/charts/funnel-chart";

const data = [
  { label: "Viewed", value: 2450 },
  { label: "Added", value: 1400 },
  { label: "Checkout", value: 820 },
  { label: "Paid", value: 610 },
];

export default function FunnelChartVerticalExample() {
  return (
    <div className="w-full p-4">
      <FunnelChart
        ariaLabel="Checkout conversion"
        data={data}
        orientation="vertical"
      />
    </div>
  );
}
