import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import AppearanceExample from "./variants/appearance";
import AppearanceSource from "./variants/appearance.tsx?raw";
import GalleryExample from "./variants/gallery";
import GallerySource from "./variants/gallery.tsx?raw";

// oxlint-disable sonarjs/no-duplicate-string -- registry generation reads the literal documentation keys.
const meta = {
  parameters: {
    docs: { description: { component: componentDocumentation("icons") } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj;

export const Appearance: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("icons", "appearance") },
      source: { code: AppearanceSource },
    },
  },
  render: AppearanceExample,
};

export const Gallery: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("icons", "gallery") },
      source: { code: GallerySource },
    },
  },
  render: GalleryExample,
};
