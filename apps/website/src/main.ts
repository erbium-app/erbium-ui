import "@/style.css";
import { IconSprite } from "@erbium/ui/components/icon-sprite";
import { RouterProvider } from "@tanstack/react-router";
import { createElement, StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { router } from "@/router";

const followSystemTheme = () => {
  const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");

  const syncTheme = () => {
    document.documentElement.classList.toggle("dark", colorScheme.matches);
  };

  syncTheme();
  colorScheme.addEventListener("change", syncTheme);
};

followSystemTheme();

const container = document.querySelector<HTMLDivElement>("#app");

if (container === null) {
  throw new Error("Missing the #app element");
}

createRoot(container).render(
  createElement(
    StrictMode,
    null,
    createElement(IconSprite),
    createElement(RouterProvider, { router })
  )
);
