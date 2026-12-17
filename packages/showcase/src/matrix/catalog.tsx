import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Matrix } from "@erbium/ui/blocks/matrix";

import type { Meta, StoryObj } from "#types";

import ColorExample from "./variants/color";
import ColorSource from "./variants/color.tsx?raw";
import CustomExample from "./variants/custom";
import CustomSource from "./variants/custom.tsx?raw";
import MotionsExample from "./variants/motions";
import MotionsSource from "./variants/motions.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import PlaybackExample from "./variants/playback";
import PlaybackSource from "./variants/playback.tsx?raw";
import SidebarExample from "./variants/sidebar";
import SidebarSource from "./variants/sidebar.tsx?raw";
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

export const Motions: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "motions") },
      source: { code: MotionsSource },
    },
  },
  render: MotionsExample,
};

export const Color: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "color") },
      source: { code: ColorSource },
    },
  },
  render: ColorExample,
};

export const Playback: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "playback") },
      source: { code: PlaybackSource },
    },
  },
  render: PlaybackExample,
};

export const Custom: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "custom") },
      source: { code: CustomSource },
    },
  },
  render: CustomExample,
};

export const Sidebar: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "sidebar") },
      source: { code: SidebarSource },
    },
  },
  render: SidebarExample,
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

export const Trace: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(name, "trace") },
      source: { code: TraceSource },
    },
  },
  render: TraceExample,
};
