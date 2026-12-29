import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Input } from "@erbium/ui/components/input";

import type { Meta, StoryObj } from "#types";

import BadgeSource from "./examples/input-badge.tsx?raw";
import BasicSource from "./examples/input-basic.tsx?raw";
import ButtonGroupSource from "./examples/input-button-group.tsx?raw";
import OverviewSource from "./examples/input-demo.tsx?raw";
import DisabledSource from "./examples/input-disabled.tsx?raw";
import FieldSource from "./examples/input-field.tsx?raw";
import FieldgroupSource from "./examples/input-fieldgroup.tsx?raw";
import FileSource from "./examples/input-file.tsx?raw";
import FormSource from "./examples/input-form.tsx?raw";
import GridSource from "./examples/input-grid.tsx?raw";
import InlineSource from "./examples/input-inline.tsx?raw";
import InputGroupSource from "./examples/input-input-group.tsx?raw";
import PasswordSource from "./examples/input-password.tsx?raw";
import RequiredSource from "./examples/input-required.tsx?raw";
import SlugSource from "./examples/input-slug.tsx?raw";
import BadgeExample from "./variants/badge";
import BasicExample from "./variants/basic";
import ButtonGroupExample from "./variants/button-group";
import DisabledExample from "./variants/disabled";
import DisabledControlExample from "./variants/disabled-control";
import DisabledControlSource from "./variants/disabled-control.tsx?raw";
import FieldExample from "./variants/field";
import FieldgroupExample from "./variants/fieldgroup";
import FileExample from "./variants/file";
import FileControlExample from "./variants/file-control";
import FileControlSource from "./variants/file-control.tsx?raw";
import FormExample from "./variants/form";
import GridExample from "./variants/grid";
import InlineExample from "./variants/inline";
import InputGroupExample from "./variants/input-group";
import InvalidExample from "./variants/invalid";
import InvalidSource from "./variants/invalid.tsx?raw";
import OverviewExample from "./variants/overview";
import PasswordExample from "./variants/password";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import RequiredExample from "./variants/required";
import SlugExample from "./variants/slug";

const meta = {
  component: Input,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("input"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Input> = {
  argTypes: {
    disabled: { control: "boolean" },
    type: {
      control: "select",
      options: ["text", "email", "number", "search", "date", "file"],
    },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const DisabledControl: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "disabled-control") },
      source: { code: DisabledControlSource },
    },
  },
  render: DisabledControlExample,
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "invalid") },
      source: { code: InvalidSource },
    },
  },
  render: InvalidExample,
};

export const FileControl: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "file-control") },
      source: { code: FileControlSource },
    },
  },
  render: FileControlExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const File: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "file") },
      source: { code: FileSource },
    },
  },
  render: FileExample,
};

export const Basic: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "basic") },
      source: { code: BasicSource },
    },
  },
  render: BasicExample,
};

export const Slug: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "slug") },
      source: { code: SlugSource },
    },
  },
  render: SlugExample,
};

export const Field: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "field") },
      source: { code: FieldSource },
    },
  },
  render: FieldExample,
};

export const Fieldgroup: Story = {
  name: "Field Group",
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "fieldgroup") },
      source: { code: FieldgroupSource },
    },
    layout: "padded",
  },
  render: FieldgroupExample,
};

export const Inline: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "inline") },
      source: { code: InlineSource },
    },
  },
  render: InlineExample,
};

export const Grid: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "grid") },
      source: { code: GridSource },
    },
    layout: "padded",
  },
  render: GridExample,
};

export const Required: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "required") },
      source: { code: RequiredSource },
    },
  },
  render: RequiredExample,
};

export const Badge: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "badge") },
      source: { code: BadgeSource },
    },
  },
  render: BadgeExample,
};

export const InputGroup: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "input-group") },
      source: { code: InputGroupSource },
    },
  },
  render: InputGroupExample,
};

export const Password: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "password") },
      source: { code: PasswordSource },
    },
  },
  render: PasswordExample,
};

export const ButtonGroup: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "button-group") },
      source: { code: ButtonGroupSource },
    },
  },
  render: ButtonGroupExample,
};

export const Form: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("input", "form") },
      source: { code: FormSource },
    },
    layout: "padded",
  },
  render: FormExample,
};
