import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Meter } from "@erbium/ui/components/meter";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/meter-demo.tsx?raw";
import CircularExample from "./variants/circular";
import CircularSource from "./variants/circular.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import RangeExample from "./variants/range";
import RangeSource from "./variants/range.tsx?raw";
import SegmentsExample from "./variants/segments";
import SegmentsSource from "./variants/segments.tsx?raw";
import VariantsExample from "./variants/variants";
import VariantsSource from "./variants/variants.tsx?raw";

const meta = {
  component: Meter,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("meter"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Meter>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Meter> = {
  argTypes: {
    max: { control: "number" },
    min: { control: "number" },
    value: { control: { max: 100, min: 0, step: 1, type: "range" } },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("meter", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("meter", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Range: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("meter", "range") },
      source: { code: RangeSource },
    },
  },
  render: RangeExample,
};

export const Circular: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("meter", "circular") },
      source: { code: CircularSource },
    },
  },
  render: CircularExample,
};

export const Segments: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("meter", "segments") },
      source: { code: SegmentsSource },
    },
  },
  render: SegmentsExample,
};

export const Variants: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("meter", "variants") },
      source: { code: VariantsSource },
    },
  },
  render: VariantsExample,
};
