import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { FunnelChart } from "@erbium/ui/charts/funnel-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";
import VerticalExample from "./variants/vertical";
import VerticalSource from "./variants/vertical.tsx?raw";

const componentName = "funnel-chart";

const meta = {
  component: FunnelChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof FunnelChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};

export const Vertical: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "vertical") },
      source: { code: VerticalSource },
    },
  },
  render: VerticalExample,
};
