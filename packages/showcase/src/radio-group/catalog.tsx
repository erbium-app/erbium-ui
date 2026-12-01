import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { RadioGroup } from "@erbium/ui/components/radio-group";

import type { Meta, StoryObj } from "../types";
import ChoiceCardSource from "./examples/radio-group-choice-card.tsx?raw";
import ControlledSource from "./examples/radio-group-controlled.tsx?raw";
import OverviewSource from "./examples/radio-group-demo.tsx?raw";
import DescriptionSource from "./examples/radio-group-description.tsx?raw";
import DisabledSource from "./examples/radio-group-disabled.tsx?raw";
import FieldsetSource from "./examples/radio-group-fieldset.tsx?raw";
import FormSource from "./examples/radio-group-form.tsx?raw";
import InvalidSource from "./examples/radio-group-invalid.tsx?raw";
import ReadOnlySource from "./examples/radio-group-read-only.tsx?raw";
import ChoiceCardExample from "./variants/choice-card";
import ControlledExample from "./variants/controlled";
import DescriptionExample from "./variants/description";
import DisabledExample from "./variants/disabled";
import FieldsetExample from "./variants/fieldset";
import FormExample from "./variants/form";
import InvalidExample from "./variants/invalid";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ReadOnlyExample from "./variants/read-only";

const componentName = "radio-group";

const meta = {
  component: RadioGroup,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof RadioGroup> = {
  argTypes: {
    defaultValue: {
      control: "select",
      description: "Initially selected value (uncontrolled).",
      options: ["one", "two", "three"],
    },
    disabled: {
      control: "boolean",
      description: "Disables every item in the group.",
    },
    onValueChange: { action: "onValueChange" },
    readOnly: {
      control: "boolean",
      description: "Focusable, but the selection cannot change.",
    },
    required: {
      control: "boolean",
      description: "A value must be chosen before submitting.",
    },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Controlled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "controlled") },
      source: { code: ControlledSource },
    },
  },
  render: ControlledExample,
};

export const ReadOnly: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "read-only") },
      source: { code: ReadOnlySource },
    },
  },
  render: ReadOnlyExample,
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

export const Description: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "description"),
      },
      source: { code: DescriptionSource },
    },
  },
  render: DescriptionExample,
};

export const ChoiceCard: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "choice-card"),
      },
      source: { code: ChoiceCardSource },
    },
  },
  render: ChoiceCardExample,
};

export const Fieldset: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "fieldset") },
      source: { code: FieldsetSource },
    },
  },
  render: FieldsetExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "disabled") },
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
