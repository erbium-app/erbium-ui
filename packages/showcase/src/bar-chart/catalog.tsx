import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { BarChart } from "@erbium/ui/charts/bar-chart";

import type { Meta, StoryObj } from "#types";

import GlassExample from "./variants/glass";
import GlassSource from "./variants/glass.tsx?raw";
import HorizontalExample from "./variants/horizontal";
import HorizontalSource from "./variants/horizontal.tsx?raw";
import LollipopExample from "./variants/lollipop";
import LollipopSource from "./variants/lollipop.tsx?raw";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import PulseExample from "./variants/pulse";
import PulseSource from "./variants/pulse.tsx?raw";
import RangeExample from "./variants/range";
import RangeSource from "./variants/range.tsx?raw";
import SquaresExample from "./variants/squares";
import SquaresSource from "./variants/squares.tsx?raw";
import StackedExample from "./variants/stacked";
import StackedSource from "./variants/stacked.tsx?raw";

const componentName = "bar-chart";

const meta = {
  component: BarChart,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof BarChart>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  axis: boolean;
  grid: boolean;
  legend: boolean;
  orientation: "vertical" | "horizontal";
  stacked: boolean;
  tooltip: boolean;
}> = {
  argTypes: {
    axis: { control: "boolean" },
    grid: { control: "boolean" },
    legend: { control: "boolean" },
    orientation: {
      control: "inline-radio",
      options: ["vertical", "horizontal"],
    },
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

export const Horizontal: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "horizontal") },
      source: { code: HorizontalSource },
    },
  },
  render: HorizontalExample,
};

export const Squares: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "squares") },
      source: { code: SquaresSource },
    },
  },
  render: SquaresExample,
};

export const Lollipop: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "lollipop") },
      source: { code: LollipopSource },
    },
  },
  render: LollipopExample,
};

export const Glass: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "glass") },
      source: { code: GlassSource },
    },
  },
  render: GlassExample,
};

export const Pulse: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "pulse") },
      source: { code: PulseSource },
    },
  },
  render: PulseExample,
};

export const Range: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "range") },
      source: { code: RangeSource },
    },
  },
  render: RangeExample,
};
