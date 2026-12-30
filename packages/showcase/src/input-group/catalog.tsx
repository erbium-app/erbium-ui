import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { InputGroup } from "@erbium/ui/components/input-group";

import type { Meta, StoryObj } from "#types";

import BlockEndSource from "./examples/input-group-block-end.tsx?raw";
import BlockStartSource from "./examples/input-group-block-start.tsx?raw";
import ButtonSource from "./examples/input-group-button.tsx?raw";
import CustomSource from "./examples/input-group-custom.tsx?raw";
import OverviewSource from "./examples/input-group-demo.tsx?raw";
import DropdownSource from "./examples/input-group-dropdown.tsx?raw";
import IconSource from "./examples/input-group-icon.tsx?raw";
import InlineEndSource from "./examples/input-group-inline-end.tsx?raw";
import InlineStartSource from "./examples/input-group-inline-start.tsx?raw";
import KbdSource from "./examples/input-group-kbd.tsx?raw";
import TextSource from "./examples/input-group-text.tsx?raw";
import TextareaSource from "./examples/input-group-textarea.tsx?raw";
import BlockEndExample from "./variants/block-end";
import BlockStartExample from "./variants/block-start";
import ButtonExample from "./variants/button";
import CustomExample from "./variants/custom";
import DropdownExample from "./variants/dropdown";
import IconExample from "./variants/icon";
import InlineEndExample from "./variants/inline-end";
import InlineStartExample from "./variants/inline-start";
import KbdExample from "./variants/kbd";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  buttonVariantOptions,
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import SizesExample from "./variants/sizes";
import SizesSource from "./variants/sizes.tsx?raw";
import StatusExample from "./variants/status";
import StatusSource from "./variants/status.tsx?raw";
import TextExample from "./variants/text";
import TextareaExample from "./variants/textarea";

const componentName = "input-group";

const meta = {
  component: InputGroup,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof InputGroup>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    align: {
      control: "select",
      options: ["inline-start", "inline-end", "block-start", "block-end"],
    },
    buttonSize: {
      control: "select",
      options: ["xs", "sm", "icon-xs", "icon-sm"],
    },
    buttonVariant: {
      control: "select",
      options: [...buttonVariantOptions],
    },
    className: { control: "text" },
    placeholder: { control: "text" },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "playground") },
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

export const Sizes: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "sizes") },
      source: { code: SizesSource },
    },
  },
  render: SizesExample,
};

export const Icon: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "icon") },
      source: { code: IconSource },
    },
  },
  render: IconExample,
};

export const Text: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "text") },
      source: { code: TextSource },
    },
  },
  render: TextExample,
};

export const Dropdown: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "dropdown") },
      source: { code: DropdownSource },
    },
  },
  render: DropdownExample,
};

export const InlineStart: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "inline-start"),
      },
      source: { code: InlineStartSource },
    },
  },
  render: InlineStartExample,
};

export const InlineEnd: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "inline-end") },
      source: { code: InlineEndSource },
    },
  },
  render: InlineEndExample,
};

export const BlockStart: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "block-start"),
      },
      source: { code: BlockStartSource },
    },
    layout: "padded",
  },
  render: BlockStartExample,
};

export const BlockEnd: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "block-end") },
      source: { code: BlockEndSource },
    },
    layout: "padded",
  },
  render: BlockEndExample,
};

export const Kbd: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "kbd") },
      source: { code: KbdSource },
    },
  },
  render: KbdExample,
};

export const Textarea: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "textarea") },
      source: { code: TextareaSource },
    },
  },
  render: TextareaExample,
};

export const Button: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "button") },
      source: { code: ButtonSource },
    },
  },
  render: ButtonExample,
};

export const Custom: Story = {
  name: "Custom Input",
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "custom") },
      source: { code: CustomSource },
    },
  },
  render: CustomExample,
};

export const Status: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "status") },
      source: { code: StatusSource },
    },
  },
  render: StatusExample,
};
