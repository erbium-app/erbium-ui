import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { AlertDialog } from "@erbium/ui/components/alert-dialog";

import type { Meta, StoryObj } from "#types";

import AsyncConfirmSource from "./examples/alert-dialog-async-confirm.tsx?raw";
import BasicSource from "./examples/alert-dialog-basic.tsx?raw";
import OverviewSource from "./examples/alert-dialog-demo.tsx?raw";
import ErrorVariantSource from "./examples/alert-dialog-error.tsx?raw";
import MediaSource from "./examples/alert-dialog-media.tsx?raw";
import SmallMediaSource from "./examples/alert-dialog-small-media.tsx?raw";
import SmallSource from "./examples/alert-dialog-small.tsx?raw";
import AsyncConfirmExample from "./variants/async-confirm";
import BasicExample from "./variants/basic";
import DeleteAccountExample from "./variants/delete-account";
import DeleteAccountSource from "./variants/delete-account.tsx?raw";
import ErrorVariantExample from "./variants/error-variant";
import MediaExample from "./variants/media";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import SmallExample from "./variants/small";
import SmallMediaExample from "./variants/small-media";

const componentName = "alert-dialog";

const meta = {
  component: AlertDialog,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof AlertDialog>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  size: "default" | "sm";
  defaultOpen: boolean;
}> = {
  argTypes: {
    defaultOpen: { control: "boolean" },
    size: { control: "select", options: ["default", "sm"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "playground"),
      },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Basic: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "basic") },
      source: { code: BasicSource },
    },
  },
  render: BasicExample,
};

export const Small: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "small") },
      source: { code: SmallSource },
    },
  },
  render: SmallExample,
};

export const Media: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "media") },
      source: { code: MediaSource },
    },
  },
  render: MediaExample,
};

export const SmallMedia: Story = {
  name: "Small with Media",
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "small-media"),
      },
      source: { code: SmallMediaSource },
    },
  },
  render: SmallMediaExample,
};

export const ErrorVariant: Story = {
  name: "Error",
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "error-variant"),
      },
      source: { code: ErrorVariantSource },
    },
  },
  render: ErrorVariantExample,
};

export const AsyncConfirm: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "async-confirm"),
      },
      source: { code: AsyncConfirmSource },
    },
  },
  render: AsyncConfirmExample,
};

export const DeleteAccount: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "delete-account"),
      },
      source: { code: DeleteAccountSource },
    },
  },
  render: DeleteAccountExample,
};
