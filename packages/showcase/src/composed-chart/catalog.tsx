import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ComposedChart } from "@erbium/ui/charts/composed-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";
import SecondaryExample from "./variants/secondary";
import SecondarySource from "./variants/secondary.tsx?raw";

const componentName = "composed-chart";

const meta = {
  component: ComposedChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ComposedChart>;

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

export const Secondary: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "secondary") },
      source: { code: SecondarySource },
    },
  },
  render: SecondaryExample,
};
