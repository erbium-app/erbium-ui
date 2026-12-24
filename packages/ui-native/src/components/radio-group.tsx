import {
  Radio,
  RadioGroup as RadioGroupPrimitive,
} from "@erbium-ui/react-native/radio-group";
import type {
  RadioGroupProps as RadioGroupPrimitiveProps,
  RadioRootProps,
} from "@erbium-ui/react-native/radio-group";
import Animated from "react-native-reanimated";

import { hitSlopFor } from "#lib/hit-slop";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

type RadioGroupProps = Styled<RadioGroupPrimitiveProps>;

/** One choice out of a few that are all in view. */
const RadioGroup = ({ className, ...props }: RadioGroupProps) => (
  <RadioGroupPrimitive
    {...props}
    className={cn("w-full gap-related", className)}
  />
);

type RadioGroupItemProps = Omit<Styled<RadioRootProps>, "children">;

const RadioGroupItem = ({ className, ...props }: RadioGroupItemProps) => (
  <Radio.Root
    hitSlop={hitSlopFor(14, true)}
    {...props}
    className={({ checked }) =>
      cn(
        "size-choice shrink-0 items-center justify-center rounded-full data-disabled:opacity-50",
        checked ? "surface-fill-selection" : "surface-control",
        className
      )
    }
  >
    <Radio.Indicator
      className="size-1.5 rounded-full bg-selection-foreground"
      render={
        <Animated.View entering={motion.markIn} exiting={motion.markOut} />
      }
    />
  </Radio.Root>
);

export { RadioGroup, RadioGroupItem };

export type { RadioGroupItemProps, RadioGroupProps };
