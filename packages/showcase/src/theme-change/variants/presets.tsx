import { Button } from "@erbium/ui/components/button";
import { FieldLegend, FieldSet } from "@erbium/ui/components/field";
import { useTheme } from "@erbium/ui/hooks/use-theme";
import { useState } from "react";

const presets = [
  { animation: "fade", label: "Fade" },
  { animation: "circle", label: "Circle" },
  { animation: "wipe", label: "Wipe" },
  { animation: "none", label: "Instant" },
] as const;

export default function ThemePresetsExample() {
  const { resolvedTheme, setTheme, theme } = useTheme();
  const [fast, setFast] = useState(false);
  const [fromButton, setFromButton] = useState(true);
  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";

  return (
    <div className="flex flex-col gap-group">
      <FieldSet className="flex flex-wrap gap-related">
        <FieldLegend>Options</FieldLegend>
        <Button
          aria-pressed={fast}
          onClick={() => {
            setFast((previous) => !previous);
          }}
          size="sm"
          variant="outline"
        >
          Fast preview
        </Button>
        <Button
          aria-pressed={fromButton}
          onClick={() => {
            setFromButton((previous) => !previous);
          }}
          size="sm"
          variant="outline"
        >
          Start circle at button
        </Button>
      </FieldSet>
      <FieldSet className="flex flex-wrap gap-related">
        <FieldLegend>Switch theme</FieldLegend>
        {presets.map(({ animation, label }) => (
          <Button
            disabled={resolvedTheme === null}
            key={animation}
            onClick={(event) => {
              void setTheme(nextTheme, {
                animation,
                duration: fast ? 240 : undefined,
                origin: fromButton ? event.currentTarget : undefined,
              });
            }}
            size="sm"
            variant="outline"
          >
            {label}
          </Button>
        ))}
        <Button
          aria-pressed={theme === "system"}
          disabled={resolvedTheme === null}
          onClick={() => {
            void setTheme("system", { animation: "none" });
          }}
          size="sm"
          variant="ghost"
        >
          System
        </Button>
      </FieldSet>
    </div>
  );
}
