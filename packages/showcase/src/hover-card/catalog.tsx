import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { HoverCard } from "@erbium/ui/components/hover-card";

import type { Meta, StoryObj } from "../types";
import BasicSource from "./examples/hover-card-basic.tsx?raw";
import OverviewSource from "./examples/hover-card-demo.tsx?raw";
import SidesSource from "./examples/hover-card-sides.tsx?raw";
import BasicExample from "./variants/basic";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import PositioningExample from "./variants/positioning";
import PositioningSource from "./variants/positioning.tsx?raw";
import SidesExample from "./variants/sides";
import TriggerDelaysExample from "./variants/trigger-delays";
import TriggerDelaysSource from "./variants/trigger-delays.tsx?raw";

const componentName = "hover-card";

const meta = {
  component: HoverCard,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof HoverCard>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    align: { control: "select", options: ["start", "center", "end"] },
    defaultOpen: { control: "boolean" },
    side: { control: "select", options: ["top", "right", "bottom", "left"] },
    sideOffset: { control: "number" },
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

export const Basic: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "basic") },
      source: { code: BasicSource },
    },
  },
  render: BasicExample,
};

export const Sides: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "sides") },
      source: { code: SidesSource },
    },
  },
  render: SidesExample,
};

export const TriggerDelays: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "trigger-delays"),
      },
      source: { code: TriggerDelaysSource },
    },
  },
  render: TriggerDelaysExample,
};

export const Positioning: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "positioning"),
      },
      source: { code: PositioningSource },
    },
  },
  render: PositioningExample,
};
