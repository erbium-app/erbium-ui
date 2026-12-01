import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import HorizontalRTLExample from "./variants/horizontal-rtl";
import HorizontalRTLSource from "./variants/horizontal-rtl.tsx?raw";
import SingleEdgeAndCustomDepthExample from "./variants/single-edge-and-custom-depth";
import SingleEdgeAndCustomDepthSource from "./variants/single-edge-and-custom-depth.tsx?raw";
import VerticalExample from "./variants/vertical";
import VerticalSource from "./variants/vertical.tsx?raw";

const componentName = "scroll-fade";

const meta = {
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta;

export default meta;

type Story = StoryObj;

export const Vertical: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "vertical") },
      source: { code: VerticalSource },
    },
  },
  render: VerticalExample,
};

export const HorizontalRTL: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "horizontal-rtl"),
      },
      source: { code: HorizontalRTLSource },
    },
  },
  render: HorizontalRTLExample,
};

export const SingleEdgeAndCustomDepth: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(
          componentName,
          "single-edge-and-custom-depth"
        ),
      },
      source: { code: SingleEdgeAndCustomDepthSource },
    },
  },
  render: SingleEdgeAndCustomDepthExample,
};
