import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { CandlestickChart } from "@erbium/ui/charts/candlestick-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: CandlestickChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("candlestick-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof CandlestickChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("candlestick-chart", "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
