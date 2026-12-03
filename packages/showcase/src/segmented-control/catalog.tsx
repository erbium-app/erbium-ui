import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { SegmentedControl } from "@erbium/ui/components/segmented-control";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/segmented-control-demo.tsx?raw";
import FormSource from "./examples/segmented-control-form.tsx?raw";
import ModeSource from "./examples/segmented-control-mode.tsx?raw";
import NavigationSource from "./examples/segmented-control-navigation.tsx?raw";
import FormExample from "./variants/form";
import ModeExample from "./variants/mode";
import NavigationExample from "./variants/navigation";
import OverviewExample from "./variants/overview";

const name = "segmented-control";

const meta = {
  component: SegmentedControl,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(name),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Mode: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "mode") },
      source: { code: ModeSource },
    },
  },
  render: ModeExample,
};

export const Navigation: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "navigation") },
      source: { code: NavigationSource },
    },
  },
  render: NavigationExample,
};

export const Form: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "form") },
      source: { code: FormSource },
    },
  },
  render: FormExample,
};
