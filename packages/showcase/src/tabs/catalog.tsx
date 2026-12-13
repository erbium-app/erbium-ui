import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Tabs } from "@erbium/ui/components/tabs";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/tabs-demo.tsx?raw";
import DisabledSource from "./examples/tabs-disabled.tsx?raw";
import IconsSource from "./examples/tabs-icons.tsx?raw";
import VerticalSource from "./examples/tabs-vertical.tsx?raw";
import ChipsExample from "./variants/chips";
import ChipsSource from "./variants/chips.tsx?raw";
import DisabledExample from "./variants/disabled";
import IconsExample from "./variants/icons";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import SelectionExample from "./variants/selection";
import SelectionSource from "./variants/selection.tsx?raw";
import VerticalExample from "./variants/vertical";

const meta = {
  component: Tabs,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("tabs"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Tabs> = {
  argTypes: {
    defaultValue: { control: "select", options: ["one", "two"] },
    orientation: { control: "select", options: ["horizontal", "vertical"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Selection: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "selection") },
      source: { code: SelectionSource },
    },
  },
  render: SelectionExample,
};

export const Vertical: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "vertical") },
      source: { code: VerticalSource },
    },
  },
  render: VerticalExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const Icons: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "icons") },
      source: { code: IconsSource },
    },
  },
  render: IconsExample,
};

export const Chips: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("tabs", "chips") },
      source: { code: ChipsSource },
    },
  },
  render: ChipsExample,
};
