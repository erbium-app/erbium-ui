import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { LiveLineChart } from "@erbium/ui/charts/live-line-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: LiveLineChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("live-line-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof LiveLineChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("live-line-chart", "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
