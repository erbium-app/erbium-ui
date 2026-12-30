import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { BoxPlotChart } from "@erbium/ui/charts/box-plot-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";
import HorizontalExample from "./variants/horizontal";
import HorizontalSource from "./variants/horizontal.tsx?raw";

const componentName = "box-plot-chart";

const meta = {
  component: BoxPlotChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof BoxPlotChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};

export const Horizontal: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "horizontal"),
      },
      source: { code: HorizontalSource },
    },
  },
  render: HorizontalExample,
};
