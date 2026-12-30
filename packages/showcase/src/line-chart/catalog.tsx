import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { LineChart } from "@erbium/ui/charts/line-chart";

import type { Meta, StoryObj } from "#types";

import BrushExample from "./variants/brush";
import BrushSource from "./variants/brush.tsx?raw";
import DatesExample from "./variants/dates";
import DatesSource from "./variants/dates.tsx?raw";
import GlowExample from "./variants/glow";
import GlowSource from "./variants/glow.tsx?raw";
import IntervalExample from "./variants/interval";
import IntervalSource from "./variants/interval.tsx?raw";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ReferenceExample from "./variants/reference";
import ReferenceSource from "./variants/reference.tsx?raw";
import TimeExample from "./variants/time";
import TimeSource from "./variants/time.tsx?raw";
import TrendExample from "./variants/trend";
import TrendSource from "./variants/trend.tsx?raw";

const componentName = "line-chart";

const meta = {
  component: LineChart,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof LineChart>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  axis: boolean;
  curve: "smooth" | "linear" | "step";
  grid: boolean;
  legend: boolean;
  points: boolean;
  tooltip: boolean;
}> = {
  argTypes: {
    axis: { control: "boolean" },
    curve: { control: "inline-radio", options: ["smooth", "linear", "step"] },
    grid: { control: "boolean" },
    legend: { control: "boolean" },
    points: { control: "boolean" },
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

export const Time: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "time") },
      source: { code: TimeSource },
    },
  },
  render: TimeExample,
};

export const Interval: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "interval") },
      source: { code: IntervalSource },
    },
  },
  render: IntervalExample,
};

export const Trend: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "trend") },
      source: { code: TrendSource },
    },
  },
  render: TrendExample,
};

export const Glow: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "glow") },
      source: { code: GlowSource },
    },
  },
  render: GlowExample,
};

export const Reference: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "reference") },
      source: { code: ReferenceSource },
    },
  },
  render: ReferenceExample,
};

export const Dates: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "dates") },
      source: { code: DatesSource },
    },
  },
  render: DatesExample,
};

export const Brush: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "brush") },
      source: { code: BrushSource },
    },
  },
  render: BrushExample,
};
