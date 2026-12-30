import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import AgentExample from "./variants/agent";
import AgentSource from "./variants/agent.tsx?raw";
import FollowUpsExample from "./variants/follow-ups";
import FollowUpsSource from "./variants/follow-ups.tsx?raw";
import ModelExample from "./variants/model";
import ModelSource from "./variants/model.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import SessionExample from "./variants/session";
import SessionSource from "./variants/session.tsx?raw";
import SubmitExample from "./variants/submit";
import SubmitSource from "./variants/submit.tsx?raw";
import SuggestionsExample from "./variants/suggestions";
import SuggestionsSource from "./variants/suggestions.tsx?raw";

const componentName = "composer";

const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation(componentName) } },
    layout: "centered",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Submit: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "submit") },
      source: { code: SubmitSource },
    },
  },
  render: SubmitExample,
};

export const Suggestions: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "suggestions"),
      },
      source: { code: SuggestionsSource },
    },
  },
  render: SuggestionsExample,
};

export const FollowUps: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "follow-ups") },
      source: { code: FollowUpsSource },
    },
  },
  render: FollowUpsExample,
};

export const Agent: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "agent") },
      source: { code: AgentSource },
    },
  },
  render: AgentExample,
};

export const Model: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "model") },
      source: { code: ModelSource },
    },
  },
  render: ModelExample,
};

export const Session: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "session") },
      source: { code: SessionSource },
    },
  },
  render: SessionExample,
};
