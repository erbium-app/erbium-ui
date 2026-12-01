import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ContextMenu } from "@erbium/ui/components/context-menu";

import type { Meta, StoryObj } from "../types";
import BasicSource from "./examples/context-menu-basic.tsx?raw";
import CheckboxesSource from "./examples/context-menu-checkboxes.tsx?raw";
import OverviewSource from "./examples/context-menu-demo.tsx?raw";
import ErrorVariantSource from "./examples/context-menu-error.tsx?raw";
import GroupsSource from "./examples/context-menu-groups.tsx?raw";
import IconsSource from "./examples/context-menu-icons.tsx?raw";
import RadioSource from "./examples/context-menu-radio.tsx?raw";
import ShortcutsSource from "./examples/context-menu-shortcuts.tsx?raw";
import SidesSource from "./examples/context-menu-sides.tsx?raw";
import SubmenuSource from "./examples/context-menu-submenu.tsx?raw";
import BasicExample from "./variants/basic";
import CheckboxesExample from "./variants/checkboxes";
import ErrorVariantExample from "./variants/error-variant";
import GroupsExample from "./variants/groups";
import IconsExample from "./variants/icons";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import RadioExample from "./variants/radio";
import SearchableExample from "./variants/searchable";
import SearchableSource from "./variants/searchable.tsx?raw";
import ShortcutsExample from "./variants/shortcuts";
import SidesExample from "./variants/sides";
import SubmenuExample from "./variants/submenu";

const componentName = "context-menu";

const meta = {
  component: ContextMenu,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ContextMenu>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    align: { control: "select", options: ["start", "center", "end"] },
    side: { control: "select", options: ["top", "right", "bottom", "left"] },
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

export const Submenu: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "submenu") },
      source: { code: SubmenuSource },
    },
  },
  render: SubmenuExample,
};

export const Shortcuts: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "shortcuts") },
      source: { code: ShortcutsSource },
    },
  },
  render: ShortcutsExample,
};

export const Groups: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "groups") },
      source: { code: GroupsSource },
    },
  },
  render: GroupsExample,
};

export const Icons: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "icons") },
      source: { code: IconsSource },
    },
  },
  render: IconsExample,
};

export const Checkboxes: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "checkboxes"),
      },
      source: { code: CheckboxesSource },
    },
  },
  render: CheckboxesExample,
};

export const Radio: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "radio") },
      source: { code: RadioSource },
    },
  },
  render: RadioExample,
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

export const Sides: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "sides") },
      source: { code: SidesSource },
    },
  },
  render: SidesExample,
};

export const Searchable: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "searchable"),
      },
      source: { code: SearchableSource },
    },
  },
  render: SearchableExample,
};
