import { Matrix } from "@erbium/ui/components/matrix";

export default function MatrixOverviewExample() {
  return (
    <div className="flex items-center gap-related text-muted-foreground">
      <Matrix status="streaming" />
      <span className="text-caption">Thinking</span>
    </div>
  );
}
