import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Editable } from "@erbium/ui/components/editable";

import type { Meta, StoryObj } from "#types";

import RenameTabSource from "./examples/editable-demo.tsx?raw";
import LabelSource from "./examples/editable-label.tsx?raw";
import LabelExample from "./variants/label";
import RenameTabExample from "./variants/rename-tab";

const meta = {
  component: Editable,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("editable"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Editable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Label: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("editable", "label") },
      source: { code: LabelSource },
    },
  },
  render: LabelExample,
};

export const RenameTab: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("editable", "rename-tab") },
      source: { code: RenameTabSource },
    },
  },
  render: RenameTabExample,
};
