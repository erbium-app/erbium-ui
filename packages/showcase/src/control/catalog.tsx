import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Control } from "@erbium/ui/components/control";

import type { Meta, StoryObj } from "../types";
import OverviewSource from "./examples/control-demo.tsx?raw";
import ActionExample from "./variants/action";
import ActionSource from "./variants/action.tsx?raw";
import DiscreteNumberExample from "./variants/discrete-number";
import DiscreteNumberSource from "./variants/discrete-number.tsx?raw";
import GroupExample from "./variants/group";
import GroupSource from "./variants/group.tsx?raw";
import ImageExample from "./variants/image";
import ImageSource from "./variants/image.tsx?raw";
import LogarithmicNumberExample from "./variants/logarithmic-number";
import LogarithmicNumberSource from "./variants/logarithmic-number.tsx?raw";
import NumberRowExample from "./variants/number";
import NumberRowSource from "./variants/number.tsx?raw";
import OverviewExample from "./variants/overview";
import RowExample from "./variants/row";
import RowSource from "./variants/row.tsx?raw";
import SectionExample from "./variants/section";
import SectionSource from "./variants/section.tsx?raw";
import SegmentedExample from "./variants/segmented";
import SegmentedSource from "./variants/segmented.tsx?raw";
import SelectExample from "./variants/select";
import SelectSource from "./variants/select.tsx?raw";
import TextExample from "./variants/text";
import TextSource from "./variants/text.tsx?raw";
import TextareaExample from "./variants/textarea";
import TextareaSource from "./variants/textarea.tsx?raw";
import ToggleExample from "./variants/toggle";
import ToggleSource from "./variants/toggle.tsx?raw";

const meta = {
  component: Control.Number,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("control"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Control.Number>;

export default meta;

type Story = StoryObj;

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const NumberRow: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "number") },
      source: { code: NumberRowSource },
    },
  },
  render: NumberRowExample,
};

export const DiscreteNumber: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("control", "discrete-number"),
      },
      source: { code: DiscreteNumberSource },
    },
  },
  render: DiscreteNumberExample,
};

export const LogarithmicNumber: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("control", "logarithmic-number"),
      },
      source: { code: LogarithmicNumberSource },
    },
  },
  render: LogarithmicNumberExample,
};

export const Text: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "text") },
      source: { code: TextSource },
    },
  },
  render: TextExample,
};

export const Textarea: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "textarea") },
      source: { code: TextareaSource },
    },
  },
  render: TextareaExample,
};

export const Toggle: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "toggle") },
      source: { code: ToggleSource },
    },
  },
  render: ToggleExample,
};

export const Segmented: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "segmented") },
      source: { code: SegmentedSource },
    },
  },
  render: SegmentedExample,
};

export const Select: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "select") },
      source: { code: SelectSource },
    },
  },
  render: SelectExample,
};

export const Image: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "image") },
      source: { code: ImageSource },
    },
  },
  render: ImageExample,
};

export const Action: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "action") },
      source: { code: ActionSource },
    },
  },
  render: ActionExample,
};

export const Section: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "section") },
      source: { code: SectionSource },
    },
  },
  render: SectionExample,
};

export const Group: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "group") },
      source: { code: GroupSource },
    },
  },
  render: GroupExample,
};

export const Row: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("control", "row") },
      source: { code: RowSource },
    },
  },
  render: RowExample,
};
