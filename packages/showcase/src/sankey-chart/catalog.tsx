import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { SankeyChart } from "@erbium/ui/charts/sankey-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: SankeyChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("sankey-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SankeyChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sankey-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
