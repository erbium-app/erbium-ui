import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Truncate } from "@erbium/ui/components/truncate";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/truncate-demo.tsx?raw";
import FadeSource from "./examples/truncate-fade.tsx?raw";
import LinesSource from "./examples/truncate-lines.tsx?raw";
import MiddleSource from "./examples/truncate-middle.tsx?raw";
import RightToLeftSource from "./examples/truncate-rtl.tsx?raw";
import TooltipSource from "./examples/truncate-tooltip.tsx?raw";
import FadeExample from "./variants/fade";
import LinesExample from "./variants/lines";
import MiddleExample from "./variants/middle";
import OverviewExample from "./variants/overview";
import RightToLeftExample from "./variants/rtl";
import TooltipExample from "./variants/tooltip";

const name = "truncate";

const meta = {
  component: Truncate,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(name),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Truncate>;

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

export const Fade: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "fade") },
      source: { code: FadeSource },
    },
  },
  render: FadeExample,
};

export const Lines: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "lines") },
      source: { code: LinesSource },
    },
  },
  render: LinesExample,
};

export const Middle: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "middle") },
      source: { code: MiddleSource },
    },
  },
  render: MiddleExample,
};

export const Tooltip: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "tooltip") },
      source: { code: TooltipSource },
    },
  },
  render: TooltipExample,
};

export const RightToLeft: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "rtl") },
      source: { code: RightToLeftSource },
    },
  },
  render: RightToLeftExample,
};
