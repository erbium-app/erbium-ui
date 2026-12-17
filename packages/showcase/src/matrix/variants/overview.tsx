import { Matrix } from "@erbium/ui/blocks/matrix";

export default function MatrixOverviewExample() {
  return (
    <div className="flex items-center gap-related text-muted-foreground">
      <Matrix />
      <span className="text-caption">Loading the report</span>
    </div>
  );
}
