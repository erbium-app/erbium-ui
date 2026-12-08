import { componentDocumentation } from "@erbium/content/markdown";

import type { Meta, StoryObj } from "../types";
import OverviewExample from "./variants/overview";
import OverviewSource from "./variants/overview.tsx?raw";

const meta = {
  parameters: {
    docs: {
      description: { component: componentDocumentation("block-editor") },
    },
    layout: "fullscreen",
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Overview: Story = {
  parameters: { docs: { source: { code: OverviewSource } } },
  render: OverviewExample,
};
