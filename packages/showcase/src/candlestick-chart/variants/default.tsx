import { CandlestickChart } from "@erbium/ui/charts/candlestick-chart";

const data = Array.from({ length: 24 }, (_, i) => {
  const open = 100 + i + Math.sin(i) * 5;
  const close = 100 + i + Math.sin(i + 1) * 5;

  return {
    open,
    close,
    date: new Date(Date.UTC(2026, 1, i + 1)),
    high: Math.max(open, close) + 3,
    low: Math.min(open, close) - 2,
  };
});

export default function CandlestickChartDefaultExample() {
  return (
    <div className="w-full p-4">
      <CandlestickChart ariaLabel="Daily open and close prices" data={data} />
    </div>
  );
}
