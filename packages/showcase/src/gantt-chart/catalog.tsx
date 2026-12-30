import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { GanttChart } from "@erbium/ui/charts/gantt-chart";

import type { Meta, StoryObj } from "#types";

import DefaultExample from "./variants/default";
import DefaultSource from "./variants/default.tsx?raw";

const meta = {
  component: GanttChart,
  parameters: {
    docs: { description: { component: componentDocumentation("gantt-chart") } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof GanttChart>;

export default meta;

export const Default: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("gantt-chart", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};
