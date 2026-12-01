import { Button } from "@erbium/ui/components/button";
import { DirectionProvider } from "@erbium/ui/components/direction";

export default function DirectionExample() {
  return (
    <div className="flex gap-8">
      <DirectionProvider direction="ltr">
        <Button>Left to right</Button>
      </DirectionProvider>
      <DirectionProvider direction="rtl">
        <Button>من اليمين إلى اليسار</Button>
      </DirectionProvider>
    </div>
  );
}
