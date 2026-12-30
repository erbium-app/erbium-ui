import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { GlobeChart } from "@erbium/ui/charts/globe-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";
import FlatExample from "./variants/flat";
import FlatSource from "./variants/flat.tsx?raw";

const componentName = "globe-chart";

const meta = {
  component: GlobeChart,
  parameters: {
    docs: { description: { component: componentDocumentation(componentName) } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof GlobeChart>;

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

export const Flat: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "flat") },
      source: { code: FlatSource },
    },
  },
  render: FlatExample,
};
