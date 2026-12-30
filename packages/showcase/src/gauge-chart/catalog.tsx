import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { GaugeChart } from "@erbium/ui/charts/gauge-chart";

import type { Meta, StoryObj } from "#types";

import ArcExample from "./variants/arc";
import ArcSource from "./variants/arc.tsx?raw";
import DialExample from "./variants/dial";
import DialSource from "./variants/dial.tsx?raw";
import LinearExample from "./variants/linear";
import LinearSource from "./variants/linear.tsx?raw";
import ProgressExample from "./variants/progress";
import ProgressSource from "./variants/progress.tsx?raw";

const componentName = "gauge-chart";

const meta = {
  component: GaugeChart,
  parameters: {
    docs: { description: { component: componentDocumentation(componentName) } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof GaugeChart>;

export default meta;

export const Arc: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "arc") },
      source: { code: ArcSource },
    },
  },
  render: ArcExample,
};

export const Linear: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "linear") },
      source: { code: LinearSource },
    },
  },
  render: LinearExample,
};

export const Dial: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "dial") },
      source: { code: DialSource },
    },
  },
  render: DialExample,
};

export const Progress: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "progress") },
      source: { code: ProgressSource },
    },
  },
  render: ProgressExample,
};
