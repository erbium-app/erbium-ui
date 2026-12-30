import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ProfitLossLine } from "@erbium/ui/charts/profit-loss-line";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: ProfitLossLine,
  parameters: {
    docs: {
      description: { component: componentDocumentation("profit-loss-line") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ProfitLossLine>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("profit-loss-line", "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
