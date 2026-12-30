import { PieChart } from "@erbium/ui/charts/pie-chart";

import { browsers } from "#pie-chart/examples/data";

export default function PieDitherExample() {
  return (
    <div className="w-full p-4">
      <PieChart
        ariaLabel="Visitors by browser"
        data={browsers}
        index="browser"
        value="visitors"
        dither
        ticks
      />
    </div>
  );
}
