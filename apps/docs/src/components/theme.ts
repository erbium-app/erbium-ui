import { changeTheme } from "@erbium/ui/lib/change-theme";
import { useSyncExternalStore } from "react";
// oxlint-disable-next-line react-doctor/no-flush-sync -- the view transition must capture the page after React has applied the theme.
import { flushSync } from "react-dom";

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

export const useTheme = () =>
  useSyncExternalStore(subscribe, snapshot, () => false);

export const toggleTheme = () => {
  const dark = !snapshot();
  changeTheme(() => {
    flushSync(() => document.documentElement.classList.toggle("dark", dark));
  });

  try {
    localStorage.setItem("erbium-theme", dark ? "dark" : "light");
  } catch {
    /* Retain the theme for this visit. */
  }
};
