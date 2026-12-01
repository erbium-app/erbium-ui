import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Toast } from "@erbium/ui/components/toast";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/toast-demo.tsx?raw";
import PromiseSource from "./examples/toast-promise.tsx?raw";
import TypesSource from "./examples/toast-types.tsx?raw";
import ActionExample from "./variants/action";
import ActionSource from "./variants/action.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ProgressExample from "./variants/progress";
import ProgressSource from "./variants/progress.tsx?raw";
import PromiseExample from "./variants/promise";
import QueueExample from "./variants/queue";
import QueueSource from "./variants/queue.tsx?raw";
import TypesExample from "./variants/types";

const meta = {
  component: Toast,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("toast"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Toast>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    description: { control: "text" },
    type: {
      control: "select",
      options: ["success", "info", "warning", "error"],
    },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Types: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "types") },
      source: { code: TypesSource },
    },
  },
  render: TypesExample,
};

// oxlint-disable-next-line sonarjs/no-globals-shadowing, sonarjs/no-built-in-override -- the export name is the published story id and manifest entry, so renaming it breaks links.
export const Promise: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "promise") },
      source: { code: PromiseSource },
    },
  },
  render: PromiseExample,
};

export const Action: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "action") },
      source: { code: ActionSource },
    },
  },
  render: ActionExample,
};

export const Progress: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "progress") },
      source: { code: ProgressSource },
    },
  },
  render: ProgressExample,
};

export const Queue: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("toast", "queue") },
      source: { code: QueueSource },
    },
  },
  render: QueueExample,
};
