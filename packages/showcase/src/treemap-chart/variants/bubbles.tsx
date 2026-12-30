import { TreemapChart } from "@erbium/ui/charts/treemap-chart";

const data = {
  name: "Storage",
  children: [
    {
      name: "Photos",
      children: [
        { name: "Raw", value: 30 },
        { name: "Exports", value: 15 },
      ],
    },
    { name: "Video", value: 28 },
    { name: "Projects", value: 18 },
    { name: "Audio", value: 9 },
  ],
};

export default function TreemapChartBubblesExample() {
  return (
    <div className="w-full p-4">
      <TreemapChart
        ariaLabel="Storage by folder"
        data={data}
        layout="bubbles"
        contours
      />
    </div>
  );
}
