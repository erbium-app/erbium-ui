import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import BackupCodesExample from "./variants/backup-codes";
import BackupCodesSource from "./variants/backup-codes.tsx?raw";
import ButtonsExample from "./variants/buttons";
import ButtonsSource from "./variants/buttons.tsx?raw";
import DisplayValueExample from "./variants/display-value";
import DisplayValueSource from "./variants/display-value.tsx?raw";
import InputExample from "./variants/input";
import InputSource from "./variants/input.tsx?raw";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";

const componentName = "copy-button";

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

export const Buttons: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "buttons") },
      source: { code: ButtonsSource },
    },
  },
  render: ButtonsExample,
};

export const Input: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "input") },
      source: { code: InputSource },
    },
  },
  render: InputExample,
};

export const DisplayValue: Story = {
  name: "Display Value",
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "display-value"),
      },
      source: { code: DisplayValueSource },
    },
  },
  render: DisplayValueExample,
};

export const BackupCodes: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "backup-codes"),
      },
      source: { code: BackupCodesSource },
    },
  },
  render: BackupCodesExample,
};
