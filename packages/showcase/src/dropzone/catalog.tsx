import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import ComposerExample from "./variants/composer";
import ComposerSource from "./variants/composer.tsx?raw";
import DialogExample from "./variants/dialog";
import DialogSource from "./variants/dialog.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";

const componentName = "dropzone";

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

export const Composer: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "composer") },
      source: { code: ComposerSource },
    },
  },
  render: ComposerExample,
};

export const Dialog: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "dialog") },
      source: { code: DialogSource },
    },
  },
  render: DialogExample,
};
