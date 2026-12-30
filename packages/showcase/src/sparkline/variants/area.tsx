import { Sparkline } from "@erbium/ui/charts/sparkline";

const data = [20, 16, 19, 29, 22, 21, 14, 25, 24, 35, 30, 41, 38, 34, 46];

export default function SparklineAreaExample() {
  return (
    <div className="w-full p-4">
      <Sparkline ariaLabel="Daily requests" data={data} variant="area" />
    </div>
  );
}
