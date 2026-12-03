import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Trace } from "@erbium/ui/blocks/trace";

import type { Meta, StoryObj } from "../types";
import CollapsibleExample from "./variants/collapsible";
import CollapsibleSource from "./variants/collapsible.tsx?raw";
import CommitExample from "./variants/commit";
import CommitSource from "./variants/commit.tsx?raw";
import DescriptionExample from "./variants/description";
import DescriptionSource from "./variants/description.tsx?raw";
import DialogExample from "./variants/dialog";
import DialogSource from "./variants/dialog.tsx?raw";
import GroupExample from "./variants/group";
import GroupSource from "./variants/group.tsx?raw";
import LineExample from "./variants/line";
import LineSource from "./variants/line.tsx?raw";
import LinkExample from "./variants/link";
import LinkSource from "./variants/link.tsx?raw";
import OpenStateExample from "./variants/open-state";
import OpenStateSource from "./variants/open-state.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import SheetExample from "./variants/sheet";
import SheetSource from "./variants/sheet.tsx?raw";
import SourcesExample from "./variants/sources";
import SourcesSource from "./variants/sources.tsx?raw";
import StatusExample from "./variants/status";
import StatusSource from "./variants/status.tsx?raw";
import StepsExample from "./variants/steps";
import StepsSource from "./variants/steps.tsx?raw";
import ThinkingExample from "./variants/thinking";
import ThinkingSource from "./variants/thinking.tsx?raw";
import ToolCallsExample from "./variants/tool-calls";
import ToolCallsSource from "./variants/tool-calls.tsx?raw";
import TurnExample from "./variants/turn";
import TurnSource from "./variants/turn.tsx?raw";

const name = "trace";

const meta = {
  component: Trace,
  parameters: {
    docs: { description: { component: componentDocumentation(name) } },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Trace>;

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

export const Line: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "line") },
      source: { code: LineSource },
    },
  },
  render: LineExample,
};

export const Status: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "status") },
      source: { code: StatusSource },
    },
  },
  render: StatusExample,
};

export const Description: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "description") },
      source: { code: DescriptionSource },
    },
  },
  render: DescriptionExample,
};

export const Group: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "group") },
      source: { code: GroupSource },
    },
  },
  render: GroupExample,
};

export const Collapsible: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "collapsible") },
      source: { code: CollapsibleSource },
    },
  },
  render: CollapsibleExample,
};

export const OpenState: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "open-state") },
      source: { code: OpenStateSource },
    },
  },
  render: OpenStateExample,
};

export const Link: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "link") },
      source: { code: LinkSource },
    },
  },
  render: LinkExample,
};

export const Dialog: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "dialog") },
      source: { code: DialogSource },
    },
  },
  render: DialogExample,
};

export const Sheet: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "sheet") },
      source: { code: SheetSource },
    },
  },
  render: SheetExample,
};

export const Sources: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "sources") },
      source: { code: SourcesSource },
    },
  },
  render: SourcesExample,
};

export const Steps: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "steps") },
      source: { code: StepsSource },
    },
  },
  render: StepsExample,
};

export const Commit: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "commit") },
      source: { code: CommitSource },
    },
  },
  render: CommitExample,
};

export const Turn: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "turn") },
      source: { code: TurnSource },
    },
  },
  render: TurnExample,
};

export const Thinking: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "thinking") },
      source: { code: ThinkingSource },
    },
  },
  render: ThinkingExample,
};

export const ToolCalls: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "tool-calls") },
      source: { code: ToolCallsSource },
    },
  },
  render: ToolCallsExample,
};
