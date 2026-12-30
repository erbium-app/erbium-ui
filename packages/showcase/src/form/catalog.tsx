import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import ValidationSource from "./examples/form-validation.tsx?raw";
import ForgotPasswordExample from "./variants/forgot-password";
import ForgotPasswordSource from "./variants/forgot-password.tsx?raw";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ServerErrorExample from "./variants/server-error";
import ServerErrorSource from "./variants/server-error.tsx?raw";
import ValidationExample from "./variants/validation";

const meta = {
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("form"),
      },
    },
  },
  tags: ["autodocs"],
} satisfies Meta;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  defaultEmail: string;
  required: boolean;
  submitLabel: string;
}> = {
  argTypes: {
    defaultEmail: { control: "text" },
    required: { control: "boolean" },
    submitLabel: { control: "text" },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("form", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Validation: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("form", "validation") },
      source: { code: ValidationSource },
    },
  },
  render: ValidationExample,
};

export const ServerError: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("form", "server-error") },
      source: { code: ServerErrorSource },
    },
  },
  render: ServerErrorExample,
};

export const ForgotPassword: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("form", "forgot-password") },
      source: { code: ForgotPasswordSource },
    },
  },
  render: ForgotPasswordExample,
};
