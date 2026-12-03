import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ToggleGroup } from "@erbium/ui/components/toggle-group";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/toggle-group-demo.tsx?raw";
import DisabledSource from "./examples/toggle-group-disabled.tsx?raw";
import FontWeightSelectorSource from "./examples/toggle-group-font-weight-selector.tsx?raw";
import OutlineSource from "./examples/toggle-group-outline.tsx?raw";
import SizeSource from "./examples/toggle-group-sizes.tsx?raw";
import SpacingSource from "./examples/toggle-group-spacing.tsx?raw";
import VerticalSource from "./examples/toggle-group-vertical.tsx?raw";
import DisabledExample from "./variants/disabled";
import FontWeightSelectorExample from "./variants/font-weight-selector";
import OutlineExample from "./variants/outline";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import SizeExample from "./variants/size";
import SpacingExample from "./variants/spacing";
import VerticalExample from "./variants/vertical";

const componentName = "toggle-group";

const meta = {
  component: ToggleGroup,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ToggleGroup>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof ToggleGroup> = {
  argTypes: {
    multiple: { control: "boolean" },
    orientation: { control: "select", options: ["horizontal", "vertical"] },
    size: {
      control: "select",
      options: [
        "xs",
        "sm",
        "default",
        "lg",
        "icon-xs",
        "icon-sm",
        "icon",
        "icon-lg",
      ],
    },
    spacing: { control: { max: 8, min: 0, step: 1, type: "range" } },
    variant: { control: "select", options: ["default", "outline"] },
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
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Outline: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "outline") },
      source: { code: OutlineSource },
    },
  },
  render: OutlineExample,
};

export const Spacing: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "spacing") },
      source: { code: SpacingSource },
    },
  },
  render: SpacingExample,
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

export const FontWeightSelector: Story = {
  name: "Custom",
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "font-weight-selector"),
      },
      source: { code: FontWeightSelectorSource },
    },
  },
  render: FontWeightSelectorExample,
};

export const Vertical: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "vertical") },
      source: { code: VerticalSource },
    },
  },
  render: VerticalExample,
};

export const Size: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "size") },
      source: { code: SizeSource },
    },
  },
  render: SizeExample,
};
