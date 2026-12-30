import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ComposedChart } from "@erbium/ui/charts/composed-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: ComposedChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("composed-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ComposedChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("composed-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
