import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { PieChart } from "@erbium/ui/charts/pie-chart";

import type { Meta, StoryObj } from "#types";

import CenterExample from "./variants/center";
import CenterSource from "./variants/center.tsx?raw";
import DitherExample from "./variants/dither";
import DitherSource from "./variants/dither.tsx?raw";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const componentName = "pie-chart";

const meta = {
  component: PieChart,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof PieChart>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  donut: boolean;
  legend: boolean;
  tooltip: boolean;
}> = {
  argTypes: {
    donut: { control: "boolean" },
    legend: { control: "boolean" },
    tooltip: { control: "boolean" },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Center: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "center") },
      source: { code: CenterSource },
    },
  },
  render: CenterExample,
};

export const Dither: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "dither") },
      source: { code: DitherSource },
    },
  },
  render: DitherExample,
};
