import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import UnavailableExample from "./variants/unavailable";
import UnavailableSource from "./variants/unavailable.tsx?raw";

const componentName = "file-link";

const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation(componentName) } },
    layout: "centered",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Unavailable: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "unavailable"),
      },
      source: { code: UnavailableSource },
    },
  },
  render: UnavailableExample,
};
