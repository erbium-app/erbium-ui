import { Uniwind, useUniwind } from "uniwind";

import { HeaderButton } from "./header-button";

/** Switches between light and dark, on every screen. */
const ThemeToggle = () => {
  const isDark = useUniwind().theme === "dark";

  return (
    <HeaderButton
      aria-label={isDark ? "Use light theme" : "Use dark theme"}
      icon={isDark ? "sun-01" : "moon"}
      onPress={() => {
        Uniwind.setTheme(isDark ? "light" : "dark");
      }}
    />
  );
};

const renderThemeToggle = () => <ThemeToggle />;

export { renderThemeToggle };
