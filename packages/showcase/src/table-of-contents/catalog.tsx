import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { TableOfContents } from "@erbium/ui/components/table-of-contents";

import type { Meta, StoryObj } from "../types";
import DrawerExample from "./variants/drawer";
import DrawerSource from "./variants/drawer.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import PopoverExample from "./variants/popover";
import PopoverSource from "./variants/popover.tsx?raw";
import RailExample from "./variants/rail";
import RailSource from "./variants/rail.tsx?raw";
import StreamingChatExample from "./variants/streaming-chat";
import StreamingChatSource from "./variants/streaming-chat.tsx?raw";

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

export const Rail: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "rail") },
      source: { code: RailSource },
    },
  },
  render: RailExample,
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

export const Popover: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "popover") },
      source: { code: PopoverSource },
    },
  },
  render: PopoverExample,
};

export const Drawer: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "drawer") },
      source: { code: DrawerSource },
    },
  },
  render: DrawerExample,
};
