import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/text-morph-demo.tsx?raw";
import OverviewExample from "./variants/overview";

const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation("text-morph") } },
    layout: "centered",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("text-morph", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};
