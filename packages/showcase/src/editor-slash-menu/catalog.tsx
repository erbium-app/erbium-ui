import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import ItemHintsExample from "./variants/item-hints";
import ItemHintsSource from "./variants/item-hints.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";

const componentName = "editor-slash-menu";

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

export const ItemHints: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "item-hints") },
      source: { code: ItemHintsSource },
    },
  },
  render: ItemHintsExample,
};
