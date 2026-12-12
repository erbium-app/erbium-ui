import { Button } from "@erbium/ui/components/button";
import { useToggle } from "@erbium/ui/hooks/use-toggle";

export default function UseToggleExample() {
  const [reversed, swap] = useToggle();

  return (
    <div className="flex items-center gap-group">
      <span aria-live="polite">
        {reversed ? "Berlin → Paris" : "Paris → Berlin"}
      </span>
      <Button variant="outline" size="sm" onClick={swap}>
        Swap cities
      </Button>
    </div>
  );
}
