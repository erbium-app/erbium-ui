import { ScatterChart } from "@erbium/ui/charts/scatter-chart";

import { products } from "#scatter-chart/examples/data";

export default function ScatterJitterExample() {
  return (
    <div className="w-full p-4">
      <ScatterChart
        ariaLabel="Price and rating by category"
        data={products}
        x="price"
        y="rating"
        group="category"
        jitter
        variant="ring"
      />
    </div>
  );
}
