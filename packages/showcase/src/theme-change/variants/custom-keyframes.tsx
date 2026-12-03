import { Button } from "@erbium/ui/components/button";
import { useTheme } from "@erbium/ui/hooks/use-theme";

export default function CustomThemeKeyframesExample() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      disabled={resolvedTheme === null}
      onClick={() => {
        void setTheme(resolvedTheme === "dark" ? "light" : "dark", {
          animation: [
            { clipPath: "inset(48% 0)", opacity: 0 },
            { clipPath: "inset(0% 0)", opacity: 1 },
          ],
          duration: 280,
          easing: "cubic-bezier(0.77, 0, 0.175, 1)",
        });
      }}
      variant="outline"
    >
      Reveal from the center
    </Button>
  );
}
