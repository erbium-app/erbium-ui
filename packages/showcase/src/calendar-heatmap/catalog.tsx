import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { CalendarHeatmap } from "@erbium/ui/charts/calendar-heatmap";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: CalendarHeatmap,
  parameters: {
    docs: {
      description: { component: componentDocumentation("calendar-heatmap") },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof CalendarHeatmap>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("calendar-heatmap", "default"),
      },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
