import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Breadcrumb } from "@erbium/ui/components/breadcrumb";

import type { Meta, StoryObj } from "../types";
import BasicSource from "./examples/breadcrumb-basic.tsx?raw";
import OverviewSource from "./examples/breadcrumb-demo.tsx?raw";
import DropdownSource from "./examples/breadcrumb-dropdown.tsx?raw";
import EllipsisSource from "./examples/breadcrumb-ellipsis.tsx?raw";
import LinkComponentSource from "./examples/breadcrumb-link.tsx?raw";
import CustomSeparatorSource from "./examples/breadcrumb-separator.tsx?raw";
import BasicExample from "./variants/basic";
import CustomSeparatorExample from "./variants/custom-separator";
import DropdownExample from "./variants/dropdown";
import EllipsisExample from "./variants/ellipsis";
import LinkComponentExample from "./variants/link-component";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const meta = {
  component: Breadcrumb,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("breadcrumb"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Breadcrumb>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{ separator: string; currentPage: string }> =
  {
    argTypes: {
      currentPage: { control: "text" },
      separator: { control: "text" },
    },
    args: PlaygroundDefaults,
    parameters: {
      docs: {
        description: {
          story: variantDocumentation("breadcrumb", "playground"),
        },
        source: { code: PlaygroundSource },
      },
    },
    render: PlaygroundExample,
  };

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("breadcrumb", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Ellipsis: Story = {
  name: "Collapsed",
  parameters: {
    docs: {
      description: { story: variantDocumentation("breadcrumb", "ellipsis") },
      source: { code: EllipsisSource },
    },
  },
  render: EllipsisExample,
};

export const Basic: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("breadcrumb", "basic") },
      source: { code: BasicSource },
    },
  },
  render: BasicExample,
};

export const Dropdown: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("breadcrumb", "dropdown") },
      source: { code: DropdownSource },
    },
  },
  render: DropdownExample,
};

export const CustomSeparator: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("breadcrumb", "custom-separator"),
      },
      source: { code: CustomSeparatorSource },
    },
  },
  render: CustomSeparatorExample,
};

export const LinkComponent: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("breadcrumb", "link-component"),
      },
      source: { code: LinkComponentSource },
    },
  },
  render: LinkComponentExample,
};
