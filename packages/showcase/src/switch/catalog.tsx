import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Switch } from "@erbium/ui/components/switch";

import type { Meta, StoryObj } from "../types";
import ChoiceCardSource from "./examples/switch-choice-card.tsx?raw";
import ControlledSource from "./examples/switch-controlled.tsx?raw";
import OverviewSource from "./examples/switch-demo.tsx?raw";
import DescriptionSource from "./examples/switch-description.tsx?raw";
import FormSource from "./examples/switch-form.tsx?raw";
import IconsSource from "./examples/switch-icons.tsx?raw";
import InvalidSource from "./examples/switch-invalid.tsx?raw";
import ReadOnlySource from "./examples/switch-read-only.tsx?raw";
import SizeSource from "./examples/switch-sizes.tsx?raw";
import ChoiceCardExample from "./variants/choice-card";
import ControlledExample from "./variants/controlled";
import DescriptionExample from "./variants/description";
import DisabledExample from "./variants/disabled";
import DisabledSource from "./variants/disabled.tsx?raw";
import FormExample from "./variants/form";
import IconsExample from "./variants/icons";
import InvalidExample from "./variants/invalid";
import OnExample from "./variants/on";
import OnSource from "./variants/on.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ReadOnlyExample from "./variants/read-only";
import SizeExample from "./variants/size";

const meta = {
  component: Switch,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("switch"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Switch> = {
  argTypes: {
    defaultChecked: {
      control: "boolean",
      description: "Initial state (uncontrolled).",
    },
    disabled: { control: "boolean", description: "Ignores user interaction." },
    onCheckedChange: { action: "onCheckedChange" },
    readOnly: {
      control: "boolean",
      description: "Focusable, but the state cannot change.",
    },
    required: {
      control: "boolean",
      description: "Must be on before the form submits.",
    },
    size: { control: "inline-radio", options: ["sm", "default"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const On: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "on") },
      source: { code: OnSource },
    },
  },
  render: OnExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const Description: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "description") },
      source: { code: DescriptionSource },
    },
  },
  render: DescriptionExample,
};

export const ChoiceCard: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "choice-card") },
      source: { code: ChoiceCardSource },
    },
    layout: "padded",
  },
  render: ChoiceCardExample,
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "invalid") },
      source: { code: InvalidSource },
    },
  },
  render: InvalidExample,
};

export const Size: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "size") },
      source: { code: SizeSource },
    },
    layout: "padded",
  },
  render: SizeExample,
};

export const Icons: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "icons") },
      source: { code: IconsSource },
    },
  },
  render: IconsExample,
};

export const Controlled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "controlled") },
      source: { code: ControlledSource },
    },
  },
  render: ControlledExample,
};

export const ReadOnly: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "read-only") },
      source: { code: ReadOnlySource },
    },
  },
  render: ReadOnlyExample,
};

export const Form: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("switch", "form") },
      source: { code: FormSource },
    },
  },
  render: FormExample,
};
