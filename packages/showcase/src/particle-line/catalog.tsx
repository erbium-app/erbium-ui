import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { ParticleLine } from "@erbium/ui/charts/particle-line";

import type { Meta, StoryObj } from "#types";

import AssembleExample from "./variants/assemble";
import AssembleSource from "./variants/assemble.tsx?raw";
import CometExample from "./variants/comet";
import CometSource from "./variants/comet.tsx?raw";
import StardustExample from "./variants/stardust";
import StardustSource from "./variants/stardust.tsx?raw";

const componentName = "particle-line";

const meta = {
  component: ParticleLine,
  parameters: {
    docs: {
      description: { component: componentDocumentation(componentName) },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ParticleLine>;

export default meta;

export const Assemble: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "assemble") },
      source: { code: AssembleSource },
    },
  },
  render: AssembleExample,
};

export const Comet: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "comet") },
      source: { code: CometSource },
    },
  },
  render: CometExample,
};

export const Stardust: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation(componentName, "stardust") },
      source: { code: StardustSource },
    },
  },
  render: StardustExample,
};
