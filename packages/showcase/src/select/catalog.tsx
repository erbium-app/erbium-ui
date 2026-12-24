import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Select } from "@erbium/ui/components/select";

import type { Meta, StoryObj } from "#types";

import AlignItemWithTriggerSource from "./examples/select-align-item.tsx?raw";
import OverviewSource from "./examples/select-demo.tsx?raw";
import DisabledSource from "./examples/select-disabled.tsx?raw";
import GroupsSource from "./examples/select-groups.tsx?raw";
import InvalidSource from "./examples/select-invalid.tsx?raw";
import ModelsSource from "./examples/select-models.tsx?raw";
import ScrollableSource from "./examples/select-scrollable.tsx?raw";
import SearchableSource from "./examples/select-searchable.tsx?raw";
import AlignItemWithTriggerExample from "./variants/align-item-with-trigger";
import DisabledExample from "./variants/disabled";
import GroupsExample from "./variants/groups";
import InvalidExample from "./variants/invalid";
import ModelsExample from "./variants/models";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ReadonlySelectionExample from "./variants/readonly-selection";
import ReadonlySelectionSource from "./variants/readonly-selection.tsx?raw";
import ScrollableExample from "./variants/scrollable";
import SearchableExample from "./variants/searchable";
import SizesExample from "./variants/sizes";
import SizesSource from "./variants/sizes.tsx?raw";

const meta = {
  component: Select,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("select"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<
  NonNullable<Parameters<typeof PlaygroundExample>[0]>
> = {
  argTypes: {
    align: { control: "select", options: ["start", "center", "end"] },
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
    side: { control: "select", options: ["top", "right", "bottom", "left"] },
    size: { control: "select", options: ["default", "sm"] },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Sizes: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "sizes") },
      source: { code: SizesSource },
    },
  },
  render: SizesExample,
};

export const Scrollable: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "scrollable") },
      source: { code: ScrollableSource },
    },
  },
  render: ScrollableExample,
};

export const Groups: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "groups") },
      source: { code: GroupsSource },
    },
  },
  render: GroupsExample,
};

export const Searchable: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "searchable") },
      source: { code: SearchableSource },
    },
  },
  render: SearchableExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const Models: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "models") },
      source: { code: ModelsSource },
    },
  },
  render: ModelsExample,
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("select", "invalid") },
      source: { code: InvalidSource },
    },
  },
  render: InvalidExample,
};

export const AlignItemWithTrigger: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("select", "align-item-with-trigger"),
      },
      source: { code: AlignItemWithTriggerSource },
    },
    layout: "padded",
  },
  render: AlignItemWithTriggerExample,
};

export const ReadonlySelection: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("select", "readonly-selection"),
      },
      source: { code: ReadonlySelectionSource },
    },
  },
  render: ReadonlySelectionExample,
};
