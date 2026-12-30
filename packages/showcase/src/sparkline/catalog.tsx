import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Sparkline } from "@erbium/ui/charts/sparkline";

import type { Meta, StoryObj } from "#types";

import AreaExample from "./variants/area";
import AreaSource from "./variants/area.tsx?raw";
import BarExample from "./variants/bar";
import BarSource from "./variants/bar.tsx?raw";
import LineExample from "./variants/line";
import LineSource from "./variants/line.tsx?raw";

const componentName = "sparkline";

const meta = {
  component: Sparkline,
  parameters: {
    docs: { description: { component: componentDocumentation(componentName) } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Sparkline>;

export default meta;

export const Line: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "line") },
      source: { code: LineSource },
    },
  },
  render: LineExample,
};

export const Area: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "area") },
      source: { code: AreaSource },
    },
  },
  render: AreaExample,
};

export const Bar: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "bar") },
      source: { code: BarSource },
    },
  },
  render: BarExample,
};
