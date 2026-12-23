import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";

import type { Meta, StoryObj } from "#types";

import CardsExample from "./variants/cards";
import CardsSource from "./variants/cards.tsx?raw";
import CustomKeyframesExample from "./variants/custom-keyframes";
import CustomKeyframesSource from "./variants/custom-keyframes.tsx?raw";
import PresetsExample from "./variants/presets";
import PresetsSource from "./variants/presets.tsx?raw";
import ToggleExample from "./variants/toggle";
import ToggleSource from "./variants/toggle.tsx?raw";

// oxlint-disable sonarjs/no-duplicate-string -- registry generation reads the literal documentation keys.
const meta = {
  parameters: {
    docs: {
      description: { component: componentDocumentation("theme-change") },
    },
  },
} satisfies Meta;

export default meta;

export const Toggle: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("theme-change", "toggle") },
      source: { code: ToggleSource },
    },
  },
  render: ToggleExample,
};

export const Cards: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("theme-change", "cards") },
      source: { code: CardsSource },
    },
  },
  render: CardsExample,
};

export const Presets: StoryObj = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("theme-change", "presets") },
      source: { code: PresetsSource },
    },
  },
  render: PresetsExample,
};

export const CustomKeyframes: StoryObj = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("theme-change", "custom-keyframes"),
      },
      source: { code: CustomKeyframesSource },
    },
  },
  render: CustomKeyframesExample,
};
