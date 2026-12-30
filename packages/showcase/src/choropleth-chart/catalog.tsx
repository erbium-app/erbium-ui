import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ChoroplethChart } from "@erbium/ui/charts/choropleth-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";
import MarkersExample from "./variants/markers";
import MarkersSource from "./variants/markers.tsx?raw";

const componentName = "choropleth-chart";

const meta = {
  component: ChoroplethChart,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ChoroplethChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};

export const Markers: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "markers") },
      source: { code: MarkersSource },
    },
  },
  render: MarkersExample,
};
