import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ScatterChart } from "@erbium/ui/charts/scatter-chart";

import type { Meta, StoryObj } from "#types";

import GradientExample from "./variants/gradient";
import GradientSource from "./variants/gradient.tsx?raw";
import JitterExample from "./variants/jitter";
import JitterSource from "./variants/jitter.tsx?raw";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const componentName = "scatter-chart";

const meta = {
  component: ScatterChart,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ScatterChart>;

export default meta;

export const Playground: StoryObj<{
  grid: boolean;
  legend: boolean;
  radius: number;
  tooltip: boolean;
}> = {
  argTypes: {
    grid: { control: "boolean" },
    legend: { control: "boolean" },
    radius: { control: { max: 10, min: 2, type: "number" } },
    tooltip: { control: "boolean" },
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

export const Jitter: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "jitter") },
      source: { code: JitterSource },
    },
  },
  render: JitterExample,
};

export const Gradient: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "gradient") },
      source: { code: GradientSource },
    },
  },
  render: GradientExample,
};
