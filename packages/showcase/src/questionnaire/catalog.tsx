import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Questionnaire } from "@erbium/ui/components/questionnaire";

import type { Meta, StoryObj } from "../types";
import AnimatedSource from "./examples/questionnaire-animated.tsx?raw";
import CardSource from "./examples/questionnaire-card.tsx?raw";
import ConditionalSource from "./examples/questionnaire-conditional.tsx?raw";
import ControlledSource from "./examples/questionnaire-controlled.tsx?raw";
import OverviewSource from "./examples/questionnaire-demo.tsx?raw";
import DialogSource from "./examples/questionnaire-dialog.tsx?raw";
import FreeformSource from "./examples/questionnaire-freeform.tsx?raw";
import MultipleSource from "./examples/questionnaire-multiple.tsx?raw";
import NavigationStateSource from "./examples/questionnaire-navigation-state.tsx?raw";
import ProgressSource from "./examples/questionnaire-progress.tsx?raw";
import ResumeSource from "./examples/questionnaire-resume.tsx?raw";
import ShortcutsSource from "./examples/questionnaire-shortcuts.tsx?raw";
import SkipSource from "./examples/questionnaire-skip.tsx?raw";
import SubmitStateSource from "./examples/questionnaire-submit-state.tsx?raw";
import ValidationSource from "./examples/questionnaire-validation.tsx?raw";
import AnimatedExample from "./variants/animated";
import CardExample from "./variants/card";
import ConditionalExample from "./variants/conditional";
import ControlledExample from "./variants/controlled";
import DialogExample from "./variants/dialog";
import FreeformExample from "./variants/freeform";
import MultipleExample from "./variants/multiple";
import NavigationStateExample from "./variants/navigation-state";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import ProgressExample from "./variants/progress";
import ResumeExample from "./variants/resume";
import ShortcutsExample from "./variants/shortcuts";
import SkipExample from "./variants/skip";
import SubmitStateExample from "./variants/submit-state";
import ValidationExample from "./variants/validation";

const meta = {
  component: Questionnaire,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("questionnaire"),
      },
    },
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Questionnaire>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<{
  prompt: string;
  description: string;
  required: boolean;
  choices: number;
}> = {
  argTypes: {
    choices: { control: { max: 5, min: 1, type: "number" } },
    description: { control: "text" },
    prompt: { control: "text" },
    required: { control: "boolean" },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "playground"),
      },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Multiple: Story = {
  name: "Multiple Selection",
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "multiple") },
      source: { code: MultipleSource },
    },
  },
  render: MultipleExample,
};

export const Freeform: Story = {
  name: "Freeform Answer",
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "freeform") },
      source: { code: FreeformSource },
    },
  },
  render: FreeformExample,
};

export const Shortcuts: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "shortcuts"),
      },
      source: { code: ShortcutsSource },
    },
  },
  render: ShortcutsExample,
};

export const Validation: Story = {
  name: "Custom Validation",
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "validation"),
      },
      source: { code: ValidationSource },
    },
  },
  render: ValidationExample,
};

export const Controlled: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "controlled"),
      },
      source: { code: ControlledSource },
    },
  },
  render: ControlledExample,
};

export const Resume: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "resume") },
      source: { code: ResumeSource },
    },
  },
  render: ResumeExample,
};

export const Conditional: Story = {
  name: "Conditional Items",
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "conditional"),
      },
      source: { code: ConditionalSource },
    },
  },
  render: ConditionalExample,
};

export const Progress: Story = {
  name: "Custom Progress",
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "progress") },
      source: { code: ProgressSource },
    },
  },
  render: ProgressExample,
};

export const Animated: Story = {
  name: "Animated Items",
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "animated") },
      source: { code: AnimatedSource },
    },
  },
  render: AnimatedExample,
};

export const Card: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "card") },
      source: { code: CardSource },
    },
  },
  render: CardExample,
};

export const Dialog: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "dialog") },
      source: { code: DialogSource },
    },
  },
  render: DialogExample,
};

export const Skip: Story = {
  name: "Explicit Skip",
  parameters: {
    docs: {
      description: { story: variantDocumentation("questionnaire", "skip") },
      source: { code: SkipSource },
    },
  },
  render: SkipExample,
};

export const NavigationState: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "navigation-state"),
      },
      source: { code: NavigationStateSource },
    },
  },
  render: NavigationStateExample,
};

export const SubmitState: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("questionnaire", "submit-state"),
      },
      source: { code: SubmitStateSource },
    },
  },
  render: SubmitStateExample,
};
