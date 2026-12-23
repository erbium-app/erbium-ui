import { Badge } from "@erbium/ui/components/badge";

export default function BadgeVariantsExample() {
  return (
    <div className="flex flex-col gap-related">
      <div className="flex gap-related">
        {(["default", "secondary", "info", "success", "warning"] as const).map(
          (variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          )
        )}
      </div>
      <div className="flex gap-related">
        {(
          [
            "error",
            "ghost-error",
            "ghost-success",
            "ghost-warning",
            "ghost-info",
          ] as const
        ).map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </div>
      <div className="flex gap-related">
        {(
          [
            "tag-gray",
            "tag-red",
            "tag-orange",
            "tag-yellow",
            "tag-green",
          ] as const
        ).map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </div>
      <div className="flex gap-related">
        {(
          [
            "tag-cyan",
            "tag-blue",
            "tag-purple",
            "tag-magenta",
            "outline",
          ] as const
        ).map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </div>
    </div>
  );
}
