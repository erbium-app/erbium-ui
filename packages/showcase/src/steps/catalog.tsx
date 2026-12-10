import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import HorizontalExample from "./variants/horizontal";
import HorizontalSource from "./variants/horizontal.tsx?raw";
import IconExample from "./variants/icon";
import IconSource from "./variants/icon.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import StatusExample from "./variants/status";
import StatusSource from "./variants/status.tsx?raw";

const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation("steps") } },
    layout: "centered",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("steps", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Status: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("steps", "status") },
      source: { code: StatusSource },
    },
  },
  render: StatusExample,
};

export const Horizontal: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("steps", "horizontal") },
      source: { code: HorizontalSource },
    },
  },
  render: HorizontalExample,
};

export const Icon: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("steps", "icon") },
      source: { code: IconSource },
    },
  },
  render: IconExample,
};
