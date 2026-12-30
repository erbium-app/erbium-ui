import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { SunburstChart } from "@erbium/ui/charts/sunburst-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: SunburstChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation("sunburst-chart") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SunburstChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sunburst-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
