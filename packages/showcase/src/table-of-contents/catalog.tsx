import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { TableOfContents } from "@erbium/ui/components/table-of-contents";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/table-of-contents-demo.tsx?raw";
import StreamingChatSource from "./examples/table-of-contents-streaming-chat.tsx?raw";
import OverviewExample from "./variants/overview";
import StreamingChatExample from "./variants/streaming-chat";

const componentName = "table-of-contents";

const meta = {
  component: TableOfContents,
  parameters: {
    docs: { description: { component: componentDocumentation(componentName) } },
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof TableOfContents>;

export default meta;

export const Overview: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const StreamingChat: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "streaming-chat"),
      },
      source: { code: StreamingChatSource },
    },
  },
  render: StreamingChatExample,
};
