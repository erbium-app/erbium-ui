import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { RingChart } from "@erbium/ui/charts/ring-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: RingChart,
  parameters: {
    docs: { description: { component: componentDocumentation("ring-chart") } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof RingChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("ring-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
