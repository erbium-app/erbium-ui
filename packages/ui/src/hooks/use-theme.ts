import { useSyncExternalStore } from "react";
// oxlint-disable-next-line react-doctor/no-flush-sync -- the palette and subscribed controls must commit before the new snapshot.
import { flushSync } from "react-dom";

import { animateThemeChange, changeTheme } from "../lib/change-theme";
import type { ThemeTransitionOptions } from "../lib/change-theme";

type Theme = "light" | "dark" | "system";

const storageKey = "erbium-theme";
const systemQuery = "(prefers-color-scheme: dark)";

/** Generate the first-paint script, optionally migrating an older local storage key. */
const createThemeScript = (legacyStorageKey?: string) => {
  const legacyKey = JSON.stringify(legacyStorageKey ?? null).replaceAll(
    "<",
    "\\u003c"
  );

  return `{
  let theme;
  try {
    theme = localStorage.getItem("${storageKey}");
    const legacyKey = ${legacyKey};
    if (theme === null && legacyKey !== null) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy === "light" || legacy === "dark") {
        theme = legacy;
        localStorage.setItem("${storageKey}", legacy);
      }
    }
  } catch {}
  if (theme !== "light" && theme !== "dark") theme = "system";
  const root = document.documentElement;
  root.dataset.themePreference = theme;
  root.classList.toggle("dark", theme === "dark" || (theme === "system" && matchMedia("${systemQuery}").matches));
}`;
};

const themeScript = createThemeScript();

const readPreference = (): Theme => {
  const value = document.documentElement.dataset.themePreference;

  return value === "light" || value === "dark" ? value : "system";
};

const snapshots = {
  light: { theme: "light", resolvedTheme: "light" },
  dark: { theme: "dark", resolvedTheme: "dark" },
  systemLight: { theme: "system", resolvedTheme: "light" },
  systemDark: { theme: "system", resolvedTheme: "dark" },
  server: { theme: null, resolvedTheme: null },
} as const;

const getSnapshot = () => {
  const theme = readPreference();

  if (theme !== "system") {
    return snapshots[theme];
  }

  return document.documentElement.classList.contains("dark")
    ? snapshots.systemDark
    : snapshots.systemLight;
};

const getServerSnapshot = () => snapshots.server;

const listeners = new Set<() => void>();
let stopListening: (() => void) | null = null;

const applyTheme = (theme: Theme, dark: boolean) => {
  const root = document.documentElement;
  root.dataset.themePreference = theme;
  root.classList.toggle("dark", dark);

  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  if (stopListening === null) {
    const media = matchMedia(systemQuery);

    const onSystemChange = () => {
      if (
        readPreference() === "system" &&
        document.documentElement.classList.contains("dark") !== media.matches
      ) {
        changeTheme(() => {
          applyTheme("system", media.matches);
        });
      }
    };

    const onStorageChange = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) {
        return;
      }

      let value: string | null;

      try {
        if (event.storageArea !== localStorage) {
          return;
        }

        value = localStorage.getItem(storageKey);
      } catch {
        return;
      }

      const theme = value === "light" || value === "dark" ? value : "system";

      if (theme !== readPreference()) {
        void animateThemeChange(
          () => {
            applyTheme(
              theme,
              theme === "dark" || (theme === "system" && media.matches)
            );
          },
          { animation: "none" }
        );
      }
    };

    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorageChange);
    onSystemChange();
    stopListening = () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorageChange);
    };
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      stopListening?.();
      stopListening = null;
    }
  };
};

const setTheme = async (theme: Theme, options?: ThemeTransitionOptions) => {
  const resolveDark = () =>
    theme === "dark" || (theme === "system" && matchMedia(systemQuery).matches);

  await animateThemeChange(
    () => {
      flushSync(() => {
        applyTheme(theme, resolveDark());
      });

      try {
        localStorage.setItem(storageKey, theme);
      } catch {
        // The current page still uses the selected theme.
      }
    },
    resolveDark() === document.documentElement.classList.contains("dark")
      ? { animation: "none" }
      : options
  );
};

/** Document theme for React controls. The preference and resolved palette are null during SSR. */
const useTheme = () => {
  const snapshot = useSyncExternalStore<
    (typeof snapshots)[keyof typeof snapshots]
  >(subscribe, getSnapshot, getServerSnapshot);

  return { ...snapshot, setTheme };
};

export { createThemeScript, themeScript, useTheme };

export type { Theme };
