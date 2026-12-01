import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { NavigationMenu } from "@erbium/ui/components/navigation-menu";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/navigation-menu-demo.tsx?raw";
import LinkComponentExample from "./variants/link-component";
import LinkComponentSource from "./variants/link-component.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const componentName = "navigation-menu";

const meta = {
  component: NavigationMenu,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof NavigationMenu>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  orientation: "horizontal" | "vertical";
  align: "start" | "center" | "end";
}> = {
  argTypes: {
    align: { control: "select", options: ["start", "center", "end"] },
    orientation: { control: "select", options: ["horizontal", "vertical"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "playground"),
      },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "overview"),
      },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const LinkComponent: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "link-component"),
      },
      source: { code: LinkComponentSource },
    },
  },
  render: LinkComponentExample,
};
