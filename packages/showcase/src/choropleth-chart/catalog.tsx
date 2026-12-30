import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ChoroplethChart } from "@erbium/ui/charts/choropleth-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: ChoroplethChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("choropleth-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ChoroplethChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("choropleth-chart", "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
