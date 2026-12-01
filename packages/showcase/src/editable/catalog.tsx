import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Editable } from "@erbium/ui/components/editable";

import type { Meta, StoryObj } from "../types";
import RenameTabSource from "./examples/editable-demo.tsx?raw";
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

export const RenameTab: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("editable", "rename-tab") },
      source: { code: RenameTabSource },
    },
  },
  render: RenameTabExample,
};
