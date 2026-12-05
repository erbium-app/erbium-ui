import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Combobox } from "@erbium/ui/components/combobox";

import type { Meta, StoryObj } from "../types";
import AutoHighlightSource from "./examples/combobox-auto-highlight.tsx?raw";
import BasicSource from "./examples/combobox-basic.tsx?raw";
import ClearButtonSource from "./examples/combobox-clear.tsx?raw";
import CustomItemsSource from "./examples/combobox-custom.tsx?raw";
import OverviewSource from "./examples/combobox-demo.tsx?raw";
import DisabledSource from "./examples/combobox-disabled.tsx?raw";
import GroupsSource from "./examples/combobox-groups.tsx?raw";
import InputGroupSource from "./examples/combobox-input-group.tsx?raw";
import InvalidSource from "./examples/combobox-invalid.tsx?raw";
import MultipleSource from "./examples/combobox-multiple.tsx?raw";
import PopupSource from "./examples/combobox-popup.tsx?raw";
import AsyncSearchExample from "./variants/async-search";
import AsyncSearchSource from "./variants/async-search.tsx?raw";
import AutoHighlightExample from "./variants/auto-highlight";
import BasicExample from "./variants/basic";
import ClearButtonExample from "./variants/clear-button";
import CustomItemsExample from "./variants/custom-items";
import DisabledExample from "./variants/disabled";
import GroupsExample from "./variants/groups";
import InputGroupExample from "./variants/input-group";
import InvalidExample from "./variants/invalid";
import ItemCollectionExample from "./variants/item-collection";
import ItemCollectionSource from "./variants/item-collection.tsx?raw";
import MultipleExample from "./variants/multiple";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import PopupExample from "./variants/popup";
import TagDelimitersExample from "./variants/tag-delimiters";
import TagDelimitersSource from "./variants/tag-delimiters.tsx?raw";
import TagDuplicatesExample from "./variants/tag-duplicates";
import TagDuplicatesSource from "./variants/tag-duplicates.tsx?raw";
import TagSuggestionsExample from "./variants/tag-suggestions";
import TagSuggestionsSource from "./variants/tag-suggestions.tsx?raw";
import TagValidationExample from "./variants/tag-validation";
import TagValidationSource from "./variants/tag-validation.tsx?raw";
import TagsExample from "./variants/tags";
import TagsSource from "./variants/tags.tsx?raw";

const meta = {
  component: Combobox,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("combobox"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Combobox>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  placeholder: string;
  disabled: boolean;
  showTrigger: boolean;
  showClear: boolean;
  autoHighlight: boolean;
}> = {
  argTypes: {
    autoHighlight: { control: "boolean" },
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
    showClear: { control: "boolean" },
    showTrigger: { control: "boolean" },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Basic: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "basic") },
      source: { code: BasicSource },
    },
  },
  render: BasicExample,
};

export const Multiple: Story = {
  name: "Multiple Selection",
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "multiple") },
      source: { code: MultipleSource },
    },
  },
  render: MultipleExample,
};

export const Tags: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "tags") },
      source: { code: TagsSource },
    },
  },
  render: TagsExample,
};

export const TagDelimiters: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("combobox", "tag-delimiters"),
      },
      source: { code: TagDelimitersSource },
    },
  },
  render: TagDelimitersExample,
};

export const TagValidation: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("combobox", "tag-validation"),
      },
      source: { code: TagValidationSource },
    },
  },
  render: TagValidationExample,
};

export const TagSuggestions: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("combobox", "tag-suggestions"),
      },
      source: { code: TagSuggestionsSource },
    },
  },
  render: TagSuggestionsExample,
};

export const TagDuplicates: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("combobox", "tag-duplicates"),
      },
      source: { code: TagDuplicatesSource },
    },
  },
  render: TagDuplicatesExample,
};

export const Groups: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "groups") },
      source: { code: GroupsSource },
    },
  },
  render: GroupsExample,
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "invalid") },
      source: { code: InvalidSource },
    },
  },
  render: InvalidExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const AutoHighlight: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("combobox", "auto-highlight"),
      },
      source: { code: AutoHighlightSource },
    },
  },
  render: AutoHighlightExample,
};

export const Popup: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "popup") },
      source: { code: PopupSource },
    },
  },
  render: PopupExample,
};

export const InputGroup: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "input-group") },
      source: { code: InputGroupSource },
    },
  },
  render: InputGroupExample,
};

export const CustomItems: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "custom-items") },
      source: { code: CustomItemsSource },
    },
  },
  render: CustomItemsExample,
};

export const ClearButton: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "clear-button") },
      source: { code: ClearButtonSource },
    },
  },
  render: ClearButtonExample,
};

export const ItemCollection: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("combobox", "item-collection"),
      },
      source: { code: ItemCollectionSource },
    },
  },
  render: ItemCollectionExample,
};

export const AsyncSearch: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("combobox", "async-search") },
      source: { code: AsyncSearchSource },
    },
  },
  render: AsyncSearchExample,
};
