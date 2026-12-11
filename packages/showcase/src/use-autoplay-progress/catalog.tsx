import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/use-autoplay-progress-demo.tsx?raw";
import OverviewExample from "./variants/overview";

const meta = {
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("use-autoplay-progress"),
      },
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
        story: variantDocumentation("use-autoplay-progress", "overview"),
      },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};
