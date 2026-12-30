import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { AreaChart } from "@erbium/ui/charts/area-chart";

import type { Meta, StoryObj } from "#types";

import DitherExample from "./variants/dither";
import DitherSource from "./variants/dither.tsx?raw";
import PatternExample from "./variants/pattern";
import PatternSource from "./variants/pattern.tsx?raw";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import RevealExample from "./variants/reveal";
import RevealSource from "./variants/reveal.tsx?raw";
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

export const Pattern: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "pattern") },
      source: { code: PatternSource },
    },
  },
  render: PatternExample,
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

export const Reveal: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "reveal") },
      source: { code: RevealSource },
    },
  },
  render: RevealExample,
};
