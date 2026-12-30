import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { FunnelChart } from "@erbium/ui/charts/funnel-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: FunnelChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("funnel-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof FunnelChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("funnel-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
