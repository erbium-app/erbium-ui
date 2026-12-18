import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Message } from "@erbium/ui/components/message";

import type { Meta, StoryObj } from "#types";

import ActionsSource from "./examples/message-actions.tsx?raw";
import AttachmentSource from "./examples/message-attachment.tsx?raw";
import AvatarSource from "./examples/message-avatar.tsx?raw";
import BranchSource from "./examples/message-branch.tsx?raw";
import OverviewSource from "./examples/message-demo.tsx?raw";
import GroupSource from "./examples/message-group.tsx?raw";
import HeaderFooterSource from "./examples/message-header-footer.tsx?raw";
import ActionsExample from "./variants/actions";
import AttachmentExample from "./variants/attachment";
import AvatarExample from "./variants/avatar";
import BranchExample from "./variants/branch";
import GroupExample from "./variants/group";
import HeaderFooterExample from "./variants/header-footer";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";

const meta = {
  component: Message,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("message"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Message>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Message> = {
  argTypes: { align: { control: "select", options: ["start", "end"] } },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Avatar: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "avatar") },
      source: { code: AvatarSource },
    },
  },
  render: AvatarExample,
};

export const Group: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "group") },
      source: { code: GroupSource },
    },
  },
  render: GroupExample,
};

export const HeaderFooter: Story = {
  name: "Header and Footer",
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "header-footer") },
      source: { code: HeaderFooterSource },
    },
  },
  render: HeaderFooterExample,
};

export const Actions: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "actions") },
      source: { code: ActionsSource },
    },
  },
  render: ActionsExample,
};

export const Branch: Story = {
  name: "Branches and Checkpoints",
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "branch") },
      source: { code: BranchSource },
    },
  },
  render: BranchExample,
};

export const Attachment: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("message", "attachment") },
      source: { code: AttachmentSource },
    },
  },
  render: AttachmentExample,
};
