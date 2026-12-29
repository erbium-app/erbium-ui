import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { SubItems } from "@erbium/ui/components/sub-item";

import type { Meta, StoryObj } from "#types";

import NestedExample from "./variants/nested";
import NestedSource from "./variants/nested.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import SearchResultsExample from "./variants/search-results";
import SearchResultsSource from "./variants/search-results.tsx?raw";

const meta = {
  component: SubItems,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("sub-item"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SubItems>;

export default meta;

type Story = StoryObj;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sub-item", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Nested: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sub-item", "nested") },
      source: { code: NestedSource },
    },
  },
  render: NestedExample,
};

export const SearchResults: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("sub-item", "search-results"),
      },
      source: { code: SearchResultsSource },
    },
  },
  render: SearchResultsExample,
};
