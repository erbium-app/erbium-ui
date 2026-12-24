import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import PagesExample from "./variants/pages";
import PagesSource from "./variants/pages.tsx?raw";
import SizesExample from "./variants/sizes";
import SizesSource from "./variants/sizes.tsx?raw";

const componentName = "chip";

const meta = {
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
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

export const Sizes: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "sizes") },
      source: { code: SizesSource },
    },
  },
  render: SizesExample,
};

export const Pages: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "pages") },
      source: { code: PagesSource },
    },
  },
  render: PagesExample,
};
