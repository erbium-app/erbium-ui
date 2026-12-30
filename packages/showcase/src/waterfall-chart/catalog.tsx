import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { WaterfallChart } from "@erbium/ui/charts/waterfall-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: WaterfallChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("waterfall-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof WaterfallChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("waterfall-chart", "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
