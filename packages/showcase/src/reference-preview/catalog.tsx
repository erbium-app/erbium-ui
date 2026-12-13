import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ReferencePreview } from "@erbium/ui/blocks/reference-preview";

import type { Meta, StoryObj } from "#types";

import ComposerSource from "./examples/reference-preview-composer.tsx?raw";
import MessageSource from "./examples/reference-preview-message.tsx?raw";
import StatesSource from "./examples/reference-preview-states.tsx?raw";
import ComposerExample from "./variants/composer";
import MessageExample from "./variants/message";
import StatesExample from "./variants/states";

const componentName = "reference-preview";

const meta = {
  component: ReferencePreview,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ReferencePreview>;

export default meta;

type Story = StoryObj;

export const Composer: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "composer") },
      source: { code: ComposerSource },
    },
  },
  render: ComposerExample,
};

export const Message: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "message") },
      source: { code: MessageSource },
    },
  },
  render: MessageExample,
};

export const States: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "states") },
      source: { code: StatesSource },
    },
  },
  render: StatesExample,
};
