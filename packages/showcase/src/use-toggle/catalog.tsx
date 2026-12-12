import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/use-toggle-demo.tsx?raw";
import OverviewExample from "./variants/overview";

const meta = {
  parameters: {
    docs: {
      description: { component: componentDocumentation("use-toggle") },
    },
    layout: "centered",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("use-toggle", "overview"),
      },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};
