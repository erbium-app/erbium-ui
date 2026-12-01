import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { DropdownMenu } from "@erbium/ui/components/dropdown-menu";

import type { Meta, StoryObj } from "../types";
import AvatarSource from "./examples/dropdown-menu-avatar.tsx?raw";
import BasicSource from "./examples/dropdown-menu-basic.tsx?raw";
import CheckboxesIconsSource from "./examples/dropdown-menu-checkboxes-icons.tsx?raw";
import CheckboxesSource from "./examples/dropdown-menu-checkboxes.tsx?raw";
import ComplexSource from "./examples/dropdown-menu-complex.tsx?raw";
import OverviewSource from "./examples/dropdown-menu-demo.tsx?raw";
import ErrorVariantSource from "./examples/dropdown-menu-error.tsx?raw";
import IconsSource from "./examples/dropdown-menu-icons.tsx?raw";
import RadioGroupSource from "./examples/dropdown-menu-radio-group.tsx?raw";
import RadioIconsSource from "./examples/dropdown-menu-radio-icons.tsx?raw";
import ShortcutsSource from "./examples/dropdown-menu-shortcuts.tsx?raw";
import SubmenuSource from "./examples/dropdown-menu-submenu.tsx?raw";
import AvatarExample from "./variants/avatar";
import BasicExample from "./variants/basic";
import CheckboxesExample from "./variants/checkboxes";
import CheckboxesIconsExample from "./variants/checkboxes-icons";
import ComplexExample from "./variants/complex";
import ErrorVariantExample from "./variants/error-variant";
import IconsExample from "./variants/icons";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import RadioGroupExample from "./variants/radio-group";
import RadioIconsExample from "./variants/radio-icons";
import SearchableExample from "./variants/searchable";
import SearchableSource from "./variants/searchable.tsx?raw";
import ShortcutsExample from "./variants/shortcuts";
import SubmenuExample from "./variants/submenu";

const componentName = "dropdown-menu";

const meta = {
  component: DropdownMenu,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof DropdownMenu>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    align: { control: "select", options: ["start", "center", "end"] },
    defaultOpen: { control: "boolean" },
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

export const RadioGroup: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "radio-group"),
      },
      source: { code: RadioGroupSource },
    },
  },
  render: RadioGroupExample,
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
      description: {
        story: variantDocumentation(componentName, "shortcuts"),
      },
      source: { code: ShortcutsSource },
    },
  },
  render: ShortcutsExample,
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

export const CheckboxesIcons: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "checkboxes-icons"),
      },
      source: { code: CheckboxesIconsSource },
    },
  },
  render: CheckboxesIconsExample,
};

export const RadioIcons: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "radio-icons"),
      },
      source: { code: RadioIconsSource },
    },
  },
  render: RadioIconsExample,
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

export const Avatar: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "avatar") },
      source: { code: AvatarSource },
    },
  },
  render: AvatarExample,
};

export const Complex: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "complex") },
      source: { code: ComplexSource },
    },
  },
  render: ComplexExample,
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
