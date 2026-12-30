import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ViolinChart } from "@erbium/ui/charts/violin-chart";

import type { Meta, StoryObj } from "#types";

import BoxExample from "./variants/box";
import BoxSource from "./variants/box.tsx?raw";
import HorizontalExample from "./variants/horizontal";
import HorizontalSource from "./variants/horizontal.tsx?raw";
import RaincloudExample from "./variants/raincloud";
import RaincloudSource from "./variants/raincloud.tsx?raw";
import SplitExample from "./variants/split";
import SplitSource from "./variants/split.tsx?raw";

const componentName = "violin-chart";

const meta = {
  component: ViolinChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ViolinChart>;

export default meta;

export const Split: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "split") },
      source: { code: SplitSource },
    },
  },
  render: SplitExample,
};

export const Raincloud: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "raincloud") },
      source: { code: RaincloudSource },
    },
  },
  render: RaincloudExample,
};

export const Horizontal: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "horizontal"),
      },
      source: { code: HorizontalSource },
    },
  },
  render: HorizontalExample,
};

export const Box: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "box") },
      source: { code: BoxSource },
    },
  },
  render: BoxExample,
};
