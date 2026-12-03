import { Button } from "@erbium/ui/components/button";
import { ThemeIcon } from "@erbium/ui/components/stateful-icon";
import { useTheme } from "@erbium/ui/hooks/use-theme";

export const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === null ? null : resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Dark theme"
      aria-pressed={dark ?? false}
      onClick={(event) => {
        void setTheme(dark === true ? "light" : "dark", {
          animation: "circle",
          origin: event.currentTarget,
        });
      }}
    >
      <ThemeIcon dark={dark} />
    </Button>
  );
};
