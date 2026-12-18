import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { MessageScroller } from "@erbium/ui/components/message-scroller";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/message-scroller-demo.tsx?raw";
import LoadEarlierHistoryExample from "./variants/load-earlier-history";
import LoadEarlierHistorySource from "./variants/load-earlier-history.tsx?raw";
import OpeningPositionExample from "./variants/opening-position";
import OpeningPositionSource from "./variants/opening-position.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ScrollCommandsExample from "./variants/scroll-commands";
import ScrollCommandsSource from "./variants/scroll-commands.tsx?raw";
import StreamingReplyExample from "./variants/streaming-reply";
import StreamingReplySource from "./variants/streaming-reply.tsx?raw";

const componentName = "message-scroller";

const meta = {
  component: MessageScroller,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof MessageScroller>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  autoScroll: boolean;
  scrollPreviousItemPeek: number;
  messageCount: number;
}> = {
  argTypes: {
    autoScroll: { control: "boolean" },
    messageCount: { control: { max: 40, min: 1, type: "number" } },
    scrollPreviousItemPeek: { control: { max: 200, min: 0, type: "number" } },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "playground"),
      },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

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

export const StreamingReply: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "streaming-reply"),
      },
      source: { code: StreamingReplySource },
    },
  },
  render: StreamingReplyExample,
};

export const OpeningPosition: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "opening-position"),
      },
      source: { code: OpeningPositionSource },
    },
  },
  render: OpeningPositionExample,
};

export const LoadEarlierHistory: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "load-earlier-history"),
      },
      source: { code: LoadEarlierHistorySource },
    },
  },
  render: LoadEarlierHistoryExample,
};

export const ScrollCommands: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "scroll-commands"),
      },
      source: { code: ScrollCommandsSource },
    },
  },
  render: ScrollCommandsExample,
};
