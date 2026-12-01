import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { CSPProvider } from "@erbium/ui/components/csp-provider";

import type { Meta, StoryObj } from "../types";
import ShowcaseSource from "./examples/csp-provider-demo.tsx?raw";
import ExternalStylesExample, {
  defaultProps as ExternalStylesDefaults,
} from "./variants/external-styles";
import ExternalStylesSource from "./variants/external-styles.tsx?raw";
import ShowcaseExample from "./variants/showcase";

const componentName = "csp-provider";

const meta = {
  component: CSPProvider,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation(componentName),
      },
    },
    layout: "centered",
  },
} satisfies Meta<typeof CSPProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ExternalStyles: Story = {
  args: ExternalStylesDefaults,
  parameters: {
    docs: {
      description: {
        story: variantDocumentation(componentName, "external-styles"),
      },
      source: { code: ExternalStylesSource },
    },
  },
  render: ExternalStylesExample,
};

export const Showcase: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "showcase") },
      source: { code: ShowcaseSource },
    },
  },
  render: ShowcaseExample,
};
