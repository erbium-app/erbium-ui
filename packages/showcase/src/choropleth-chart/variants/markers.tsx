import { ChoroplethChart } from "@erbium/ui/charts/choropleth-chart";

const data = {
  type: "FeatureCollection" as const,
  features: Array.from({ length: 15 }, (_, i) => {
    const x = (i % 5) * 30 - 72;
    const y = Math.floor(i / 5) * 28 - 40;

    return {
      type: "Feature" as const,
      properties: { name: `Region ${i + 1}`, value: 5 + ((i * 17) % 90) },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [x, y],
            [x, y + 22],
            [x + 24, y + 22],
            [x + 24, y],
            [x, y],
          ],
        ],
      },
    };
  }),
};

export default function ChoroplethChartMarkersExample() {
  return (
    <div className="w-full p-4">
      <ChoroplethChart
        ariaLabel="Sample geographic regions"
        data={data}
        dots
        markers={[{ label: "Station", coordinates: [0, 0] }]}
      />
    </div>
  );
}
