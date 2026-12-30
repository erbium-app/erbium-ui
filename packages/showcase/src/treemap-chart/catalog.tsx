import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { TreemapChart } from "@erbium/ui/charts/treemap-chart";

import type { Meta, StoryObj } from "#types";

import BubblesExample from "./variants/bubbles";
import BubblesSource from "./variants/bubbles.tsx?raw";
import ConvexExample from "./variants/convex";
import ConvexSource from "./variants/convex.tsx?raw";
import SquaredExample from "./variants/squared";
import SquaredSource from "./variants/squared.tsx?raw";

const componentName = "treemap-chart";

const meta = {
  component: TreemapChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof TreemapChart>;

export default meta;

export const Squared: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "squared") },
      source: { code: SquaredSource },
    },
  },
  render: SquaredExample,
};

export const Convex: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "convex") },
      source: { code: ConvexSource },
    },
  },
  render: ConvexExample,
};

export const Bubbles: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "bubbles") },
      source: { code: BubblesSource },
    },
  },
  render: BubblesExample,
};
