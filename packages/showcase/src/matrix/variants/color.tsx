import { Matrix } from "@erbium/ui/blocks/matrix";

export default function MatrixColorExample() {
  return (
    <div className="flex items-center gap-group">
      <Matrix motion="orbit" className="size-4 text-muted-foreground" />
      <Matrix motion="orbit" className="size-5 text-info" />
      <Matrix motion="orbit" className="size-6 text-success" />
      <Matrix motion="orbit" className="size-8 text-warning" />
      <Matrix motion="orbit" className="size-10 text-error" />
    </div>
  );
}
