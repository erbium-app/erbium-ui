import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ButtonGroup } from "@erbium/ui/components/button-group";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/button-group-demo.tsx?raw";
import DropdownMenuSource from "./examples/button-group-dropdown.tsx?raw";
import InputGroupSource from "./examples/button-group-input-group.tsx?raw";
import InputSource from "./examples/button-group-input.tsx?raw";
import NestedSource from "./examples/button-group-nested.tsx?raw";
import OrientationSource from "./examples/button-group-orientation.tsx?raw";
import PopoverSource from "./examples/button-group-popover.tsx?raw";
import SelectSource from "./examples/button-group-select.tsx?raw";
import SeparatorSource from "./examples/button-group-separator.tsx?raw";
import SizeSource from "./examples/button-group-size.tsx?raw";
import SplitSource from "./examples/button-group-split.tsx?raw";
import TextSource from "./examples/button-group-text.tsx?raw";
import DropdownMenuExample from "./variants/dropdown-menu";
import InputExample from "./variants/input";
import InputGroupExample from "./variants/input-group";
import NestedExample from "./variants/nested";
import OrientationExample from "./variants/orientation";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import PopoverExample from "./variants/popover";
import SelectExample from "./variants/select";
import SeparatorExample from "./variants/separator";
import SizeExample from "./variants/size";
import SplitExample from "./variants/split";
import TextExample from "./variants/text";

const componentName = "button-group";

const meta = {
  component: ButtonGroup,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ButtonGroup>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    orientation: { control: "select", options: ["horizontal", "vertical"] },
    size: { control: "select", options: ["default", "xs", "sm", "lg"] },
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

export const Orientation: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "orientation"),
      },
      source: { code: OrientationSource },
    },
  },
  render: OrientationExample,
};

export const Size: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "size") },
      source: { code: SizeSource },
    },
  },
  render: SizeExample,
};

export const Nested: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "nested") },
      source: { code: NestedSource },
    },
  },
  render: NestedExample,
};

export const Separator: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "separator") },
      source: { code: SeparatorSource },
    },
  },
  render: SeparatorExample,
};

export const Input: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "input") },
      source: { code: InputSource },
    },
  },
  render: InputExample,
};

export const InputGroup: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "input-group"),
      },
      source: { code: InputGroupSource },
    },
  },
  render: InputGroupExample,
};

export const DropdownMenu: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "dropdown-menu"),
      },
      source: { code: DropdownMenuSource },
    },
  },
  render: DropdownMenuExample,
};

export const Select: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "select") },
      source: { code: SelectSource },
    },
  },
  render: SelectExample,
};

export const Popover: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "popover") },
      source: { code: PopoverSource },
    },
  },
  render: PopoverExample,
};

export const Split: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "split") },
      source: { code: SplitSource },
    },
  },
  render: SplitExample,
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
