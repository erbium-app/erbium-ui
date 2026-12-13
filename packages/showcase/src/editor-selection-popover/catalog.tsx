import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import AskExample from "./variants/ask";
import AskSource from "./variants/ask.tsx?raw";
import CommentExample from "./variants/comment";
import CommentSource from "./variants/comment.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";

const componentName = "editor-selection-popover";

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

export const Ask: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "ask") },
      source: { code: AskSource },
    },
  },
  render: AskExample,
};

export const Comment: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "comment") },
      source: { code: CommentSource },
    },
  },
  render: CommentExample,
};
