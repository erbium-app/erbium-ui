import { Button } from "../components/button";
import { ThemeIcon } from "../components/stateful-icon";
import { useTheme } from "../hooks/use-theme";
import type { ThemeTransitionOptions } from "../lib/change-theme";

interface ThemeToggleProps {
  "aria-label"?: string;
  className?: string;
  disabled?: boolean;
  transition?: Omit<ThemeTransitionOptions, "origin">;
}

/** Toggle the document palette with a circular reveal centered on the button. */
const ThemeToggle = ({
  "aria-label": label = "Dark theme",
  className,
  disabled,
  transition,
}: ThemeToggleProps) => {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === null ? null : resolvedTheme === "dark";

  return (
    <Button
      aria-label={label}
      aria-pressed={dark ?? false}
      className={className}
      data-slot="theme-toggle"
      disabled={disabled === true || resolvedTheme === null}
      onClick={(event) => {
        void setTheme(dark === true ? "light" : "dark", {
          ...transition,
          animation: transition?.animation ?? "circle",
          origin: event.currentTarget,
        });
      }}
      size="icon"
      type="button"
      variant="ghost"
    >
      <ThemeIcon dark={dark} />
    </Button>
  );
};

export { ThemeToggle };

export type { ThemeToggleProps };
