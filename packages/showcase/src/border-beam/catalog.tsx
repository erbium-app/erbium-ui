import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { BorderBeam } from "@erbium/ui/blocks/border-beam";

import type { Meta, StoryObj } from "#types";

import CardSource from "./examples/border-beam-card.tsx?raw";
import InputSource from "./examples/border-beam-input.tsx?raw";
import StoppedSource from "./examples/border-beam-stopped.tsx?raw";
import TonesSource from "./examples/border-beam-tones.tsx?raw";
import CardExample from "./variants/card";
import InputExample from "./variants/input";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import StoppedExample from "./variants/stopped";
import TonesExample from "./variants/tones";

const componentName = "border-beam";

const meta = {
  component: BorderBeam,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof BorderBeam>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof BorderBeam> = {
  argTypes: {
    effect: { control: "select", options: ["sweep", "orbit"] },
    playback: { control: "select", options: ["once", "loop", "stopped"] },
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

export const Card: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "card") },
      source: { code: CardSource },
    },
  },
  render: CardExample,
};

export const Input: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "input") },
      source: { code: InputSource },
    },
  },
  render: InputExample,
};

export const Stopped: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "stopped") },
      source: { code: StoppedSource },
    },
  },
  render: StoppedExample,
};

export const Tones: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "tones") },
      source: { code: TonesSource },
    },
  },
  render: TonesExample,
};
