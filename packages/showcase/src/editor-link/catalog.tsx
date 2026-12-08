import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import StaticToolbarExample from "./variants/static-toolbar";
import StaticToolbarSource from "./variants/static-toolbar.tsx?raw";

const componentName = "editor-link";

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

export const StaticToolbar: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "static-toolbar"),
      },
      source: { code: StaticToolbarSource },
    },
  },
  render: StaticToolbarExample,
};
