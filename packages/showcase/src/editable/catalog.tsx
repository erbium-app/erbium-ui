import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Editable } from "@erbium/ui/components/editable";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/editable-demo.tsx?raw";
import RecordDetailsSource from "./examples/editable-details.tsx?raw";
import OverviewExample from "./variants/overview";
import RecordDetailsExample from "./variants/record-details";

const meta = {
  component: Editable,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("editable"),
      },
    },
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Editable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("editable", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const RecordDetails: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("editable", "record-details"),
      },
      source: { code: RecordDetailsSource },
    },
    layout: "centered",
  },
  render: RecordDetailsExample,
};
