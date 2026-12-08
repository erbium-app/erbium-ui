import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import SearchableExample from "./variants/searchable";
import SearchableSource from "./variants/searchable.tsx?raw";

const componentName = "editor-block-menu";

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

export const Searchable: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "searchable") },
      source: { code: SearchableSource },
    },
  },
  render: SearchableExample,
};
