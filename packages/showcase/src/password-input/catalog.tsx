import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { PasswordInput } from "@erbium/ui/components/password-input";

import type { Meta, StoryObj } from "../types";
import ControlledSource from "./examples/password-input-controlled.tsx?raw";
import CustomSource from "./examples/password-input-custom.tsx?raw";
import OverviewSource from "./examples/password-input-demo.tsx?raw";
import DisabledSource from "./examples/password-input-disabled.tsx?raw";
import FormSource from "./examples/password-input-form.tsx?raw";
import InvalidSource from "./examples/password-input-invalid.tsx?raw";
import NewPasswordSource from "./examples/password-input-new-password.tsx?raw";
import ControlledExample from "./variants/controlled";
import CustomExample from "./variants/custom";
import DisabledExample from "./variants/disabled";
import FormExample from "./variants/form";
import InvalidExample from "./variants/invalid";
import NewPasswordExample from "./variants/new-password";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const componentName = "password-input";

const meta = {
  component: PasswordInput,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof PasswordInput>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof PasswordInput> = {
  argTypes: {
    autoComplete: {
      control: "select",
      options: ["current-password", "new-password"],
    },
    defaultVisible: { control: "boolean" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "playground"),
      },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "overview"),
      },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const NewPassword: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "new-password"),
      },
      source: { code: NewPasswordSource },
    },
  },
  render: NewPasswordExample,
};

export const Form: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "form") },
      source: { code: FormSource },
    },
  },
  render: FormExample,
};

export const Controlled: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "controlled"),
      },
      source: { code: ControlledSource },
    },
  },
  render: ControlledExample,
};

export const Custom: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "custom") },
      source: { code: CustomSource },
    },
  },
  render: CustomExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "disabled"),
      },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "invalid") },
      source: { code: InvalidSource },
    },
  },
  render: InvalidExample,
};
