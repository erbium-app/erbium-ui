import { icons } from "@erbium-ui/icons/vite";
import { sourceInspector } from "@erbium/devtools/vite";
import type { StorybookConfig } from "@storybook/tanstack-react";
import tailwindcss from "@tailwindcss/vite";

const config: StorybookConfig = {
  addons: ["@storybook/addon-docs", "@storybook/addon-themes"],
  framework: { name: "@storybook/tanstack-react", options: {} },
  staticDirs: [
    "../../../packages/showcase/public",
    { from: "../../docs/public/favicon.svg", to: "/favicon.svg" },
    { from: "../../docs/public/logo.svg", to: "/logo.svg" },
  ],
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  viteFinal: (viteConfig) => {
    viteConfig.plugins = [
      // SAFETY: As for Tailwind below, the cast only bridges two copies of the Vite types.
      sourceInspector() as NonNullable<typeof viteConfig.plugins>[number],
      ...(viteConfig.plugins ?? []),
      // SAFETY: The cast bridges the same two copies of the Vite types.
      icons() as NonNullable<typeof viteConfig.plugins>[number],
      // SAFETY: Vite flattens nested plugin arrays, so the Tailwind plugins are one valid entry.
      // The cast only bridges the Vite types of Tailwind and Storybook.
      tailwindcss() as NonNullable<typeof viteConfig.plugins>[number],
    ];

    return viteConfig;
  },
};

export default config;
