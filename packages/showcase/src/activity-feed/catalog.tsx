import type { Meta, StoryObj } from "../types";
import { componentDocumentation, variantDocumentation } from "@erbium/content/markdown";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import StepsExample from "./variants/steps";
import StepsSource from "./variants/steps.tsx?raw";
import TraceExample from "./variants/trace";
import TraceSource from "./variants/trace.tsx?raw";

const component = "activity-feed";

const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation(component) } },
    layout: "padded",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(component, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Steps: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(component, "steps") },
      source: { code: StepsSource },
    },
  },
  render: StepsExample,
};

export const Trace: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(component, "trace") },
      source: { code: TraceSource },
    },
  },
  render: TraceExample,
};
