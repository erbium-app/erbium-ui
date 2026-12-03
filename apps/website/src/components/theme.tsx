import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { changeTheme } from "@erbium/ui/lib/change-theme";
import { useSyncExternalStore } from "react";
// oxlint-disable-next-line react-doctor/no-flush-sync -- the view transition must capture the page after React has applied the theme.
import { flushSync } from "react-dom";

const storageKey = "erbium-app-theme";

/** Runs before the first paint, so a stored or system dark theme never flashes light. */
export const themeScript = `try { const theme = localStorage.getItem('${storageKey}'); document.documentElement.classList.toggle('dark', theme === 'dark' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches)); } catch {}`;

const snapshot = () => document.documentElement.classList.contains("dark");

const subscribe = (onStoreChange: () => void) => {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["class"],
    attributes: true,
  });

  return () => {
    observer.disconnect();
  };
};

const useTheme = () => useSyncExternalStore(subscribe, snapshot, () => false);

const toggleTheme = () => {
  const dark = !snapshot();
  changeTheme(() => {
    flushSync(() => document.documentElement.classList.toggle("dark", dark));
  });

  try {
    localStorage.setItem(storageKey, dark ? "dark" : "light");
  } catch {
    /* Retain the theme for this visit. */
  }
};

const glyph =
  "transition-transform duration-ui-slow ease-ui-out motion-reduce:transition-none";

/* Sun in light, moon in dark. The `dark:` variant picks the glyph, so the server render is right. */
export const ThemeToggle = () => {
  const dark = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      aria-pressed={dark}
    >
      <span
        aria-hidden="true"
        className="inline-grid *:col-start-1 *:row-start-1"
        data-theme-motion=""
      >
        <Icon
          name="sun-03"
          className={`${glyph} dark:scale-0 dark:-rotate-90`}
        />
        <Icon
          name="moon-02"
          className={`${glyph} scale-0 rotate-90 dark:scale-100 dark:rotate-0`}
        />
      </span>
    </Button>
  );
};
