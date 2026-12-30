import { SankeyChart } from "@erbium/ui/charts/sankey-chart";

const data = {
  nodes: [
    { name: "Online" },
    { name: "Retail" },
    { name: "Revenue" },
    { name: "Costs" },
    { name: "Profit" },
  ],
  links: [
    { source: 0, target: 2, value: 72 },
    { source: 1, target: 2, value: 28 },
    { source: 2, target: 3, value: 62 },
    { source: 2, target: 4, value: 38 },
  ],
};

export default function SankeyChartDefaultExample() {
  return (
    <div className="w-full p-4">
      <SankeyChart ariaLabel="Allocation of operating income" data={data} />
    </div>
  );
}
