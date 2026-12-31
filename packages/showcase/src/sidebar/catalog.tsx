import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { SidebarPanel } from "@erbium/ui/components/sidebar";

import type { Meta, StoryObj } from "#types";

import OverviewSource from "./examples/sidebar-demo.tsx?raw";
import InsetExample from "./variants/inset";
import InsetSource from "./variants/inset.tsx?raw";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import RenameExample from "./variants/rename";
import RenameSource from "./variants/rename.tsx?raw";
import RightToLeftExample from "./variants/right-to-left";
import RightToLeftSource from "./variants/right-to-left.tsx?raw";
import RowMenusExample from "./variants/row-menus";
import RowMenusSource from "./variants/row-menus.tsx?raw";
import SearchExample from "./variants/search";
import SearchSource from "./variants/search.tsx?raw";
import SettingsDialogExample from "./variants/settings-dialog";
import SettingsDialogSource from "./variants/settings-dialog.tsx?raw";
import ViewsExample from "./variants/views";
import ViewsSource from "./variants/views.tsx?raw";

const PlaygroundSource = OverviewSource;

const meta = {
  component: SidebarPanel,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("sidebar"),
      },
    },
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof SidebarPanel>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  side: "left" | "right";
  variant: "sidebar" | "inset";
  collapsible: "offcanvas" | "icon" | "none";
  defaultOpen: boolean;
}> = {
  argTypes: {
    collapsible: { control: "select", options: ["offcanvas", "icon", "none"] },
    defaultOpen: { control: "boolean" },
    side: { control: "select", options: ["left", "right"] },
    variant: { control: "select", options: ["sidebar", "inset"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const SettingsDialog: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("sidebar", "settings-dialog"),
      },
      source: { code: SettingsDialogSource },
    },
  },
  render: SettingsDialogExample,
};

export const Views: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "views") },
      source: { code: ViewsSource },
    },
  },
  render: ViewsExample,
};

export const Search: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "search") },
      source: { code: SearchSource },
    },
  },
  render: SearchExample,
};

export const RowMenus: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "row-menus") },
      source: { code: RowMenusSource },
    },
  },
  render: RowMenusExample,
};

export const Rename: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "rename") },
      source: { code: RenameSource },
    },
  },
  render: RenameExample,
};

export const Inset: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "inset") },
      source: { code: InsetSource },
    },
  },
  render: InsetExample,
};

export const RightToLeft: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("sidebar", "right-to-left") },
      source: { code: RightToLeftSource },
    },
  },
  render: RightToLeftExample,
};
