import type { Meta, StoryObj } from "../types";
import { componentDocumentation, variantDocumentation } from "@erbium/content/markdown";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import MilestonesExample from "./variants/milestones";
import MilestonesSource from "./variants/milestones.tsx?raw";
import SubscriptionsExample from "./variants/subscriptions";
import SubscriptionsSource from "./variants/subscriptions.tsx?raw";
import TraceExample from "./variants/trace";
import TraceSource from "./variants/trace.tsx?raw";

const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation("timeline") } },
    layout: "padded",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("timeline", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Milestones: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("timeline", "milestones") },
      source: { code: MilestonesSource },
    },
  },
  render: MilestonesExample,
};

export const Subscriptions: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("timeline", "subscriptions") },
      source: { code: SubscriptionsSource },
    },
  },
  render: SubscriptionsExample,
};

export const Trace: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("timeline", "trace") },
      source: { code: TraceSource },
    },
  },
  render: TraceExample,
};
