import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { GlobeChart } from "@erbium/ui/charts/globe-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: GlobeChart,
  parameters: {
    docs: { description: { component: componentDocumentation("globe-chart") } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof GlobeChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("globe-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
