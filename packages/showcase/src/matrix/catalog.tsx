import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Matrix } from "@erbium/ui/components/matrix";

import type { Meta, StoryObj } from "#types";

import ActivitiesExample from "./variants/activities";
import ActivitiesSource from "./variants/activities.tsx?raw";
import AgentAppExample from "./variants/agent";
import AgentAppSource from "./variants/agent.tsx?raw";
import CodingAgentExample from "./variants/coding";
import CodingAgentSource from "./variants/coding.tsx?raw";
import OfflineWriteExample from "./variants/offline-write";
import OfflineWriteSource from "./variants/offline-write.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import StatusesExample from "./variants/statuses";
import StatusesSource from "./variants/statuses.tsx?raw";
import SyncExample from "./variants/sync";
import SyncSource from "./variants/sync.tsx?raw";
import TraceExample from "./variants/trace";
import TraceSource from "./variants/trace.tsx?raw";

const name = "matrix";

const meta = {
  component: Matrix,
  parameters: {
    docs: { description: { component: componentDocumentation(name) } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Matrix>;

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

export const Statuses: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "statuses") },
      source: { code: StatusesSource },
    },
  },
  render: StatusesExample,
};

export const Trace: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "trace") },
      source: { code: TraceSource },
    },
  },
  render: TraceExample,
};

export const Activities: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "activities") },
      source: { code: ActivitiesSource },
    },
  },
  render: ActivitiesExample,
};

export const CodingAgent: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "coding") },
      source: { code: CodingAgentSource },
    },
  },
  render: CodingAgentExample,
};

export const AgentApp: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "agent") },
      source: { code: AgentAppSource },
    },
  },
  render: AgentAppExample,
};

export const Sync: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "sync") },
      source: { code: SyncSource },
    },
  },
  render: SyncExample,
};

export const OfflineWrite: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "offline-write") },
      source: { code: OfflineWriteSource },
    },
  },
  render: OfflineWriteExample,
};
