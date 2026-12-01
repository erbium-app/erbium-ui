import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Toggle } from "@erbium/ui/components/toggle";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/toggle-demo.tsx?raw";
import DisabledSource from "./examples/toggle-disabled.tsx?raw";
import OutlineSource from "./examples/toggle-outline.tsx?raw";
import SizeSource from "./examples/toggle-sizes.tsx?raw";
import WithTextSource from "./examples/toggle-text.tsx?raw";
import DisabledExample from "./variants/disabled";
import DisabledControlExample from "./variants/disabled-control";
import DisabledControlSource from "./variants/disabled-control.tsx?raw";
import OutlineExample from "./variants/outline";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import PressedExample from "./variants/pressed";
import PressedSource from "./variants/pressed.tsx?raw";
import SizeExample from "./variants/size";
import WithTextExample from "./variants/with-text";

const meta = {
  component: Toggle,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("toggle"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Toggle>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Toggle> = {
  argTypes: {
    defaultPressed: { control: "boolean" },
    size: { control: "select", options: ["default", "sm", "lg"] },
    variant: { control: "select", options: ["default", "outline"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Pressed: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "pressed") },
      source: { code: PressedSource },
    },
  },
  render: PressedExample,
};

export const DisabledControl: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("toggle", "disabled-control"),
      },
      source: { code: DisabledControlSource },
    },
  },
  render: DisabledControlExample,
};

export const Outline: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "outline") },
      source: { code: OutlineSource },
    },
  },
  render: OutlineExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const WithText: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "with-text") },
      source: { code: WithTextSource },
    },
  },
  render: WithTextExample,
};

export const Size: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toggle", "size") },
      source: { code: SizeSource },
    },
  },
  render: SizeExample,
};
