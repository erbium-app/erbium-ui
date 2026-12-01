import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { StatefulButton } from "@erbium/ui/components/stateful-button";

import type { Meta, StoryObj } from "../types";
import TanStackFormSource from "./examples/stateful-button-form.tsx?raw";
import AsyncActionExample from "./variants/async-action";
import AsyncActionSource from "./variants/async-action.tsx?raw";
import DirectionsExample from "./variants/directions";
import DirectionsSource from "./variants/directions.tsx?raw";
import TanStackFormExample from "./variants/tan-stack-form";

const componentName = "stateful-button";

const meta = {
  component: StatefulButton,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
  },
} satisfies Meta<typeof StatefulButton>;

export default meta;

type Story = StoryObj;

export const AsyncAction: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "async-action"),
      },
      source: { code: AsyncActionSource },
    },
  },
  render: AsyncActionExample,
};

export const TanStackForm: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "tan-stack-form"),
      },
      source: { code: TanStackFormSource },
    },
  },
  render: TanStackFormExample,
};

export const Directions: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "directions"),
      },
      source: { code: DirectionsSource },
    },
  },
  render: DirectionsExample,
};
