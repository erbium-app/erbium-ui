import type { Meta, StoryObj } from "../types";

import { VideoPlayerContainer } from "@erbium/ui/blocks/video-player";
import { componentDocumentation, variantDocumentation } from "@erbium/content/markdown";

import OverviewExample from "./variants/overview";

import OverviewSource from "./examples/video-player-demo.tsx?raw";

import VideoFileExample from "./variants/file";

import VideoFileSource from "./variants/file.tsx?raw";

import ChaptersExample from "./variants/chapters";

import ChaptersSource from "./variants/chapters.tsx?raw";

import CustomControlsExample from "./variants/custom-controls";

import CustomControlsSource from "./variants/custom-controls.tsx?raw";

import ChangingVideosExample from "./variants/changing-videos";

import ChangingVideosSource from "./variants/changing-videos.tsx?raw";

import RightToLeftExample from "./variants/rtl";

import RightToLeftSource from "./variants/rtl.tsx?raw";

const catalog = "video-player";

const meta = {
  component: VideoPlayerContainer,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(catalog),
      },
    },
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof VideoPlayerContainer>;

export default meta;

type Story = StoryObj;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(catalog, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const VideoFile: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(catalog, "file") },
      source: { code: VideoFileSource },
    },
  },
  render: VideoFileExample,
};

export const Chapters: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(catalog, "chapters") },
      source: { code: ChaptersSource },
    },
  },
  render: ChaptersExample,
};

export const CustomControls: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(catalog, "custom-controls") },
      source: { code: CustomControlsSource },
    },
  },
  render: CustomControlsExample,
};

export const ChangingVideos: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(catalog, "changing-videos") },
      source: { code: ChangingVideosSource },
    },
  },
  render: ChangingVideosExample,
};

export const RightToLeft: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(catalog, "rtl") },
      source: { code: RightToLeftSource },
    },
  },
  render: RightToLeftExample,
};
