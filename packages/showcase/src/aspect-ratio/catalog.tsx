import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { AspectRatio } from "@erbium/ui/components/aspect-ratio";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/aspect-ratio-demo.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import PortraitExample from "./variants/portrait";
import PortraitSource from "./variants/portrait.tsx?raw";
import SquareExample from "./variants/square";
import SquareSource from "./variants/square.tsx?raw";

const componentName = "aspect-ratio";

const meta = {
  component: AspectRatio,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof AspectRatio>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof AspectRatio> = {
  argTypes: {
    ratio: { control: { max: 4, min: 0.25, step: 0.25, type: "number" } },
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
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Square: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "square") },
      source: { code: SquareSource },
    },
  },
  render: SquareExample,
};

export const Portrait: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "portrait") },
      source: { code: PortraitSource },
    },
  },
  render: PortraitExample,
};
