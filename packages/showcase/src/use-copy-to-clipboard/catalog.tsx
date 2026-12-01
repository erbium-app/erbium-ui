import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/use-copy-to-clipboard-demo.tsx?raw";
import CustomButtonExample from "./variants/custom-button";
import CustomButtonSource from "./variants/custom-button.tsx?raw";
import OverviewExample from "./variants/overview";

const componentName = "use-copy-to-clipboard";

const meta = {
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "overview"),
      },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const CustomButton: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "custom-button"),
      },
      source: { code: CustomButtonSource },
    },
  },
  render: CustomButtonExample,
};
