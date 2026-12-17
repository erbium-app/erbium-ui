/// <reference types="vite/client" />
import "#styles.css";
import { Feedback } from "@erbium/devtools/feedback";
import { ShowcaseProviders, ShowcaseSurface } from "@erbium/showcase/preview";
import { DrawerIndent } from "@erbium/ui/components/drawer";
import { IconSprite } from "@erbium/ui/components/icon-sprite";
import { withThemeByClassName } from "@storybook/addon-themes";
import type { Preview } from "@storybook/tanstack-react";
import { createElement } from "react";
import { createRoot } from "react-dom/client";

import { ThemeAwareDocsContainer } from "./docs-container";

// Its own root, so the toolbar appears once per frame, not once per story on a docs page.
if (import.meta.env.DEV && !document.querySelector("#erbium-feedback")) {
  const container = document.createElement("div");
  document.body.append(container);
  container.id = "erbium-feedback";
  createRoot(container).render(
    createElement(Feedback, { appName: "Storybook" })
  );
}

const preview: Preview = {
  decorators: [
    withThemeByClassName({
      defaultTheme: "light",
      themes: {
        dark: "dark",
        light: "",
      },
    }),
    (Story, context) => {
      const isDocs = context.viewMode === "docs";
      const isCentered = context.parameters.layout === "centered";

      return createElement(
        ShowcaseProviders,
        { toast: !isDocs },
        !isDocs && createElement(IconSprite),
        isDocs
          ? createElement(ShowcaseSurface, null, createElement(Story))
          : createElement(
              DrawerIndent,
              {
                className: isCentered
                  ? "flex items-center justify-center"
                  : undefined,
              },
              createElement(ShowcaseSurface, null, createElement(Story))
            )
      );
    },
  ],
  parameters: {
    controls: {
      matchers: { color: /(?:background|color)$/iu, date: /Date$/iu },
    },
    docs: { container: ThemeAwareDocsContainer },
    options: {
      storySort: {
        method: "alphabetical",
        order: ["Foundations", "Components", "Hooks", "Utilities", "Providers"],
      },
    },
  },
  tags: ["autodocs"],
};

export default preview;
