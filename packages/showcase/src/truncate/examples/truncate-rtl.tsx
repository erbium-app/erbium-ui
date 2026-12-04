import { DirectionProvider } from "@erbium/ui/components/direction";
import { Truncate, TruncateMiddle } from "@erbium/ui/components/truncate";

export default function TruncateRtlExample() {
  return (
    <DirectionProvider direction="rtl">
      <div
        dir="rtl"
        lang="fa"
        className="flex w-48 flex-col gap-tight text-control"
      >
        <Truncate>یادداشت‌های برنامه‌ریزی فصلی برای تیم طراحی</Truncate>
        <Truncate variant="fade">
          یادداشت‌های برنامه‌ریزی فصلی برای تیم طراحی
        </Truncate>
        <TruncateMiddle text="گزارش-سالانه-نهایی-بازبینی‌شده.pdf" />
      </div>
    </DirectionProvider>
  );
}
