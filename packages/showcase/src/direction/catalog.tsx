import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { DirectionProvider } from "@erbium/ui/components/direction";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/direction-demo.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const meta = {
  component: DirectionProvider,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("direction"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof DirectionProvider>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{ direction: "ltr" | "rtl" }> = {
  argTypes: { direction: { control: "select", options: ["ltr", "rtl"] } },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("direction", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("direction", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};
