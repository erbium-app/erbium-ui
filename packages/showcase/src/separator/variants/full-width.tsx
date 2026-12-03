import { Separator } from "@erbium/ui/components/separator";

export default function SeparatorFullWidthExample() {
  return (
    <div className="grid w-72 gap-section">
      <div className="overflow-hidden rounded-lg surface-panel py-3">
        <div className="px-3 pb-3 text-caption">Card header</div>
        <Separator />
        <div className="grid gap-group p-3 text-caption text-muted-foreground separator-inset">
          Card content
          <Separator />
          Inset content divider
        </div>
      </div>
      <div className="grid gap-group text-caption text-muted-foreground">
        Canvas
        <Separator />
        <Separator variant="full" />
      </div>
    </div>
  );
}
