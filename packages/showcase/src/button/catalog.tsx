import {
  componentDocumentation,
  variantDocumentation,
} from "@erbium/content/markdown";
import { Button } from "@erbium/ui/components/button";

import type { Meta, StoryObj } from "#types";

import DefaultSource from "./examples/button-default.tsx?raw";
import OverviewSource from "./examples/button-demo.tsx?raw";
import ErrorVariantSource from "./examples/button-error.tsx?raw";
import FailureSource from "./examples/button-failure.tsx?raw";
import FormErrorSource from "./examples/button-form-error.tsx?raw";
import TanStackFormSource from "./examples/button-form.tsx?raw";
import GhostSource from "./examples/button-ghost.tsx?raw";
import IconSource from "./examples/button-icon.tsx?raw";
import LinkSource from "./examples/button-link.tsx?raw";
import OutlineSource from "./examples/button-outline.tsx?raw";
import RoundedSource from "./examples/button-rounded.tsx?raw";
import SecondarySource from "./examples/button-secondary.tsx?raw";
import SizeSource from "./examples/button-size.tsx?raw";
import WithIconSource from "./examples/button-with-icon.tsx?raw";
import AsLinkExample from "./variants/as-link";
import AsLinkSource from "./variants/as-link.tsx?raw";
import AsyncActionExample from "./variants/async-action";
import AsyncActionSource from "./variants/async-action.tsx?raw";
import ButtonGroupExample from "./variants/button-group";
import ButtonGroupSource from "./variants/button-group.tsx?raw";
import DefaultExample from "./variants/default";
import DisabledExample from "./variants/disabled";
import DisabledSource from "./variants/disabled.tsx?raw";
import ErrorVariantExample from "./variants/error-variant";
import FailureExample from "./variants/failure";
import FormErrorExample from "./variants/form-error";
import GhostExample from "./variants/ghost";
import HotkeyExample from "./variants/hotkey";
import HotkeySource from "./variants/hotkey.tsx?raw";
import IconExample from "./variants/icon";
import LinkExample from "./variants/link";
import LoadingExample from "./variants/loading";
import LoadingDirectionsExample from "./variants/loading-directions";
import LoadingDirectionsSource from "./variants/loading-directions.tsx?raw";
import LoadingSource from "./variants/loading.tsx?raw";
import OutlineExample from "./variants/outline";
import OverviewExample from "./variants/overview";
import PlaygroundExample, {
  defaultProps as PlaygroundDefaults,
} from "./variants/playground";
import PlaygroundSource from "./variants/playground.tsx?raw";
import RoundedExample from "./variants/rounded";
import SecondaryExample from "./variants/secondary";
import ShortcutsExample from "./variants/shortcuts";
import ShortcutsSource from "./variants/shortcuts.tsx?raw";
import SizeExample from "./variants/size";
import SizesExample from "./variants/sizes";
import SizesSource from "./variants/sizes.tsx?raw";
import TanStackFormExample from "./variants/tan-stack-form";
import VariantsExample from "./variants/variants";
import VariantsSource from "./variants/variants.tsx?raw";
import WithIconExample from "./variants/with-icon";

const meta = {
  component: Button,
  parameters: {
    docs: {
      description: {
        component: componentDocumentation("button"),
      },
    },
    layout: "centered",
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj;

export const Playground: StoryObj<typeof Button> = {
  argTypes: {
    state: {
      control: "select",
      description:
        "The action's phase, for an owner above the button. Uncontrolled buttons follow the promise `onClick` returns.",
      options: ["idle", "loading", "success", "error"],
      table: { defaultValue: { summary: "idle" } },
    },
    size: {
      control: "select",
      description: "Button size, including icon-only sizes.",
      options: [
        "default",
        "xs",
        "sm",
        "lg",
        "icon",
        "icon-xs",
        "icon-sm",
        "icon-lg",
      ],
      table: { defaultValue: { summary: "default" } },
    },
    variant: {
      control: "select",
      description: "Visual style of the button.",
      options: [
        "default",
        "outline",
        "ghost",
        "error",
        "ghost-error",
        "ghost-success",
        "ghost-warning",
        "ghost-info",
        "secondary",
        "link",
      ],
      table: { defaultValue: { summary: "default" } },
    },
  },
  args: PlaygroundDefaults,
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "playground") },
      source: { code: PlaygroundSource },
    },
  },
  render: PlaygroundExample,
};

export const Overview: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "overview") },
      source: { code: OverviewSource },
    },
  },
  render: OverviewExample,
};

export const Variants: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "variants") },
      source: { code: VariantsSource },
    },
  },
  render: VariantsExample,
};

export const Sizes: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "sizes") },
      source: { code: SizesSource },
    },
  },
  render: SizesExample,
};

export const Shortcuts: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "shortcuts") },
      source: { code: ShortcutsSource },
    },
  },
  render: ShortcutsExample,
};

export const Hotkey: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "hotkey") },
      source: { code: HotkeySource },
    },
  },
  render: HotkeyExample,
};

export const Disabled: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "disabled") },
      source: { code: DisabledSource },
    },
  },
  render: DisabledExample,
};

export const Loading: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "loading") },
      source: { code: LoadingSource },
    },
  },
  render: LoadingExample,
};

export const AsyncAction: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "async-action") },
      source: { code: AsyncActionSource },
    },
  },
  render: AsyncActionExample,
};

export const Failure: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "failure") },
      source: { code: FailureSource },
    },
  },
  render: FailureExample,
};

export const TanStackForm: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "tan-stack-form") },
      source: { code: TanStackFormSource },
    },
  },
  render: TanStackFormExample,
};

export const FormError: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "form-error") },
      source: { code: FormErrorSource },
    },
  },
  render: FormErrorExample,
};

export const LoadingDirections: Story = {
  parameters: {
    docs: {
      description: {
        story: variantDocumentation("button", "loading-directions"),
      },
      source: { code: LoadingDirectionsSource },
    },
  },
  render: LoadingDirectionsExample,
};

export const Size: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "size") },
      source: { code: SizeSource },
    },
  },
  render: SizeExample,
};

export const Default: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "default") },
      source: { code: DefaultSource },
    },
  },
  render: DefaultExample,
};

export const Outline: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "outline") },
      source: { code: OutlineSource },
    },
  },
  render: OutlineExample,
};

export const Secondary: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "secondary") },
      source: { code: SecondarySource },
    },
  },
  render: SecondaryExample,
};

export const Ghost: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "ghost") },
      source: { code: GhostSource },
    },
  },
  render: GhostExample,
};

export const ErrorVariant: Story = {
  name: "Error",
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "error-variant") },
      source: { code: ErrorVariantSource },
    },
  },
  render: ErrorVariantExample,
};

export const Link: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "link") },
      source: { code: LinkSource },
    },
  },
  render: LinkExample,
};

export const Icon: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "icon") },
      source: { code: IconSource },
    },
  },
  render: IconExample,
};

export const Rounded: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "rounded") },
      source: { code: RoundedSource },
    },
  },
  render: RoundedExample,
};

export const ButtonGroup: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "button-group") },
      source: { code: ButtonGroupSource },
    },
  },
  render: ButtonGroupExample,
};

export const WithIcon: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "with-icon") },
      source: { code: WithIconSource },
    },
  },
  render: WithIconExample,
};

export const AsLink: Story = {
  parameters: {
    docs: {
      description: { story: variantDocumentation("button", "as-link") },
      source: { code: AsLinkSource },
    },
  },
  render: AsLinkExample,
};
