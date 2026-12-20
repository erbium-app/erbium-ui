import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import AvatarExample from "./variants/avatar";
import AvatarSource from "./variants/avatar.tsx?raw";
import ControlledExample from "./variants/controlled";
import ControlledSource from "./variants/controlled.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";
import RoundExample from "./variants/round";
import RoundSource from "./variants/round.tsx?raw";
import SelectionExample from "./variants/selection";
import SelectionSource from "./variants/selection.tsx?raw";
import UploadExample from "./variants/upload";
import UploadSource from "./variants/upload.tsx?raw";

const componentName = "cropper";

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

export const Round: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "round") },
      source: { code: RoundSource },
    },
  },
  render: RoundExample,
};

export const Selection: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "selection") },
      source: { code: SelectionSource },
    },
  },
  render: SelectionExample,
};

export const Controlled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "controlled") },
      source: { code: ControlledSource },
    },
  },
  render: ControlledExample,
};

export const Avatar: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "avatar") },
      source: { code: AvatarSource },
    },
  },
  render: AvatarExample,
};

export const Upload: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "upload") },
      source: { code: UploadSource },
    },
  },
  render: UploadExample,
};
