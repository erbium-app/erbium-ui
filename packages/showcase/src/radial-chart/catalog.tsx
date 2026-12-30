import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { RadialChart } from "@erbium/ui/charts/radial-chart";

import type { Meta, StoryObj } from "#types";

import AreaExample from "./variants/area";
import AreaSource from "./variants/area.tsx?raw";
import BarsExample from "./variants/bars";
import BarsSource from "./variants/bars.tsx?raw";
import DotsExample from "./variants/dots";
import DotsSource from "./variants/dots.tsx?raw";
import LineExample from "./variants/line";
import LineSource from "./variants/line.tsx?raw";
import RingsExample from "./variants/rings";
import RingsSource from "./variants/rings.tsx?raw";

const componentName = "radial-chart";

const meta = {
  component: RadialChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof RadialChart>;

export default meta;

export const Bars: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "bars") },
      source: { code: BarsSource },
    },
  },
  render: BarsExample,
};

export const Dots: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "dots") },
      source: { code: DotsSource },
    },
  },
  render: DotsExample,
};

export const Rings: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "rings") },
      source: { code: RingsSource },
    },
  },
  render: RingsExample,
};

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
