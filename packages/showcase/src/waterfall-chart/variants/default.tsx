import { WaterfallChart } from "@erbium/ui/charts/waterfall-chart";

const data = [
  { label: "Opening", value: 120 },
  { label: "Sales", value: 58 },
  { label: "Payroll", value: -42 },
  { label: "Rent", value: -15 },
  { label: "Closing", total: true },
];

export default function WaterfallChartDefaultExample() {
  return (
    <div className="w-full p-4">
      <WaterfallChart ariaLabel="Quarterly cash flow" data={data} />
    </div>
  );
}
