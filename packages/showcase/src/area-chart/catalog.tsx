import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { AreaChart } from "@erbium/ui/charts/area-chart";

import type { Meta, StoryObj } from "../types";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import StackedExample from "./variants/stacked";
import StackedSource from "./variants/stacked.tsx?raw";

const componentName = "area-chart";

const meta = {
  component: AreaChart,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof AreaChart>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  axis: boolean;
  curve: "smooth" | "linear" | "step";
  fill: "gradient" | "solid";
  grid: boolean;
  legend: boolean;
  stacked: boolean;
  tooltip: boolean;
}> = {
  argTypes: {
    axis: { control: "boolean" },
    curve: { control: "inline-radio", options: ["smooth", "linear", "step"] },
    fill: { control: "inline-radio", options: ["gradient", "solid"] },
    grid: { control: "boolean" },
    legend: { control: "boolean" },
    stacked: { control: "boolean" },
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

export const Stacked: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "stacked") },
      source: { code: StackedSource },
    },
  },
  render: StackedExample,
};
