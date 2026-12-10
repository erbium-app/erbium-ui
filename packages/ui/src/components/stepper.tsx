import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  Stepper as StepperPrimitive,
  useStepperItem,
  useStepperSelector,
} from "@erbium-ui/react/stepper";
import type { StepperNextState, StepperStep } from "@erbium-ui/react/stepper";
import * as React from "react";

import { StepIndicatorDot } from "../blocks/step-indicator";
import { buttonVariants } from "../classes/button";
import {
  stepsItemVariants,
  stepsStatusTransition,
  stepsTitleOffset,
  stepsVariants,
} from "../classes/steps";
import { animateLayout } from "../lib/animate-layout";
import { cn } from "../lib/utils";
import { Icon } from "./icon";
import { Spinner } from "./spinner";
import { StepsLine, StepsMarker, StepsOrientationContext } from "./steps";

/**
 * Erbium's stepper: the @erbium-ui/react stepper primitive drawn with the markers and lines of
 * `Steps`. Steps are an ordered list of buttons, the current one `aria-current="step"`; the root
 * announces each new step. To only show a sequence, use `Steps`.
 */
const Stepper = ({
  className,
  children,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Root>) => (
  <StepperPrimitive.Root
    data-slot="stepper"
    orientation={orientation}
    className={cn(
      "group/stepper flex w-full min-w-0 flex-col gap-section",
      className
    )}
    {...props}
  >
    <StepsOrientationContext value={orientation}>
      {children}
    </StepsOrientationContext>
    <StepperPrimitive.Announcer />
  </StepperPrimitive.Root>
);

const StepperList = ({
  className,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.List>) => (
  <StepperPrimitive.List
    data-slot="stepper-list"
    className={cn(
      stepsVariants({ orientation: React.use(StepsOrientationContext) }),
      className
    )}
    {...props}
  />
);

/** Filled from what was done, not where the user is, so going back keeps the line whole. */
const StepperLine = () => (
  <StepsLine filled={useStepperItem().resolution !== null} />
);

/** One step, with the line to the next one. */
const StepperItem = ({
  children,
  className,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Item>) => {
  const orientation = React.use(StepsOrientationContext);

  return (
    <StepperPrimitive.Item
      data-slot="stepper-item"
      className={cn(
        stepsItemVariants({ orientation }),
        orientation === "vertical" && "flex-col items-start",
        // Narrow screens keep every mark but only the current step's text, which stays readable.
        orientation === "horizontal" &&
          "max-sm:[&:not([data-status=current])_[data-slot=stepper-text]]:sr-only",
        className
      )}
      {...props}
    >
      {children}
      <StepperLine />
    </StepperPrimitive.Item>
  );
};

const StepperTrigger = ({
  className,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Trigger>) => (
  <StepperPrimitive.Trigger
    data-slot="stepper-trigger"
    className={cn(
      // The padding is for the hover fill. Drawn outside, it leaves the marker on the item's edge.
      "touch-target -m-1 flex max-w-[calc(100%+0.5rem)] min-w-0 items-start gap-related rounded-lg p-1 text-start outline-none",
      "transition-colors duration-150 motion-reduce:transition-none",
      "not-aria-disabled:not-aria-[current=step]:hover:bg-accent",
      "aria-disabled:cursor-not-allowed aria-[current=step]:cursor-default",
      className
    )}
    {...props}
  />
);

/**
 * The mark's default content: a check, a dash, an alert or the step's number. It follows what was
 * done with the step, so a completed step the user returns to keeps its check.
 */
const IndicatorContent = () => {
  const item = useStepperItem();

  if (item.pending) {
    return <Spinner size="xs" />;
  }

  if (item.invalid) {
    return <Icon name="triangle-alert" />;
  }

  if (item.resolution === "complete") {
    return <Icon name="check" />;
  }

  if (item.resolution === "skipped") {
    return <Icon name="minus" />;
  }

  return item.position;
};

/**
 * The step's mark. The fill says where the user is and the symbol says what was done, so the two
 * never compete: only the current step is solid.
 */
const StepperIndicator = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Indicator>) => (
  <StepperPrimitive.Indicator
    render={<StepsMarker />}
    data-slot="stepper-indicator"
    className={cn(
      "data-invalid:bg-error-soft data-invalid:text-error-soft-foreground data-invalid:data-[status=current]:bg-fill-error data-invalid:data-[status=current]:text-error-foreground",
      className
    )}
    {...props}
  >
    {children ?? <IndicatorContent />}
  </StepperPrimitive.Indicator>
);

/** Holds the title and description beside the mark. */
const StepperText = ({ className, ...props }: React.ComponentProps<"span">) => (
  <span
    data-slot="stepper-text"
    className={cn("flex min-w-0 flex-col", className)}
    {...props}
  />
);

const StepperTitle = ({
  className,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Title>) => (
  <StepperPrimitive.Title
    data-slot="stepper-title"
    className={cn(
      "truncate text-control text-foreground data-invalid:text-error data-[status=upcoming]:text-muted-foreground",
      stepsStatusTransition,
      stepsTitleOffset,
      className
    )}
    {...props}
  />
);

const StepperDescription = ({
  className,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Description>) => (
  <StepperPrimitive.Description
    data-slot="stepper-description"
    className={cn("truncate text-metadata text-muted-foreground", className)}
    {...props}
  />
);

/**
 * "Optional" beside an optional step's title. The trigger already announces it, so this copy is
 * hidden from assistive technology.
 */
const StepperOptional = ({
  className,
  children = "Optional",
  ...props
}: React.ComponentProps<"span">) => {
  const item = useStepperItem();

  return item.optional ? (
    <span
      aria-hidden="true"
      data-slot="stepper-optional"
      className={cn("text-control-sm text-muted-foreground", className)}
      {...props}
    >
      {children}
    </span>
  ) : null;
};

/** Content under a step in a vertical stepper, in line with its title. */
const StepperContent = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="stepper-content"
    className={cn(
      "w-full min-w-0 ps-[calc(var(--steps-marker)+var(--space-related))]",
      className
    )}
    {...props}
  />
);

const StepperPanel = ({
  className,
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Panel>) => (
  <StepperPrimitive.Panel
    data-slot="stepper-panel"
    className={cn("min-w-0 outline-none", className)}
    {...props}
  />
);

/** The step indicator's dot, drawn for the surrounding step. */
const StepperDot = () => (
  <StepIndicatorDot orientation={useStepperItem().orientation} />
);

const stepNumber = (_step: StepperStep, position: number) => `Step ${position}`;

type StepperDotsProps = Omit<
  React.ComponentProps<typeof StepperPrimitive.List>,
  "children"
> & {
  /** Each step's accessible name, before its status. @default "Step 1", "Step 2", … */
  label?: (step: StepperStep, position: number) => string;
};

/** A step joining or leaving the flow pops in or out, and the dots around it make room. */
const animateDots = animateLayout({ items: "pop" });

/**
 * The flow as the step indicator's dots, for a compact stepper such as a questionnaire's. Each
 * enabled step is a dot: the current one stretches into a pill, done ones fill, and one the flow
 * cannot reach yet is blocked. Give it an `aria-label` that names the sequence.
 */
const StepperDots = ({
  className,
  label = stepNumber,
  ref,
  "aria-label": ariaLabel = "Progress",
  ...props
}: StepperDotsProps) => {
  const steps = useStepperSelector((view) => view.flow.enabled);

  return (
    <StepperPrimitive.List
      ref={useMergedRefs(ref, animateDots)}
      data-slot="stepper-dots"
      aria-label={ariaLabel}
      className={cn(
        "m-0 flex w-fit list-none items-center p-0 [--step-direction:1] [--step-progress:1] rtl:[--step-direction:-1]",
        "data-[orientation=vertical]:flex-col",
        className
      )}
      {...props}
    >
      {steps.map((step, index) => (
        <StepperPrimitive.Item key={step.id} value={step.id} className="flex">
          <StepperPrimitive.Trigger
            data-slot="stepper-dot"
            className={cn(
              "group/step relative flex items-center justify-center rounded-full p-1.5",
              "not-aria-disabled:not-aria-[current=step]:cursor-pointer not-aria-disabled:not-aria-[current=step]:hover:bg-accent",
              "aria-disabled:cursor-not-allowed aria-[current=step]:cursor-default"
            )}
          >
            <StepperDot />
            <span className="sr-only">{label(step, index + 1)}</span>
          </StepperPrimitive.Trigger>
        </StepperPrimitive.Item>
      ))}
    </StepperPrimitive.List>
  );
};

/** The row of Previous, Skip and Next. */
const StepperActions = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="stepper-actions"
    className={cn(
      "flex items-center justify-end gap-related *:first:me-auto",
      className
    )}
    {...props}
  />
);

const controlClassName = (
  variant: "default" | "outline" | "ghost",
  className?: string
) =>
  cn(
    buttonVariants({ variant }),
    // A pending control keeps full strength: it is busy, not unavailable.
    "data-pending:opacity-100",
    className
  );

const StepperPrevious = ({
  className,
  children = "Back",
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Previous>) => (
  <StepperPrimitive.Previous
    data-slot="stepper-previous"
    // On the first step there is nowhere to go back to, so the button keeps its place unseen.
    className={controlClassName(
      "outline",
      cn("data-[blocked=first]:invisible", className)
    )}
    {...props}
  >
    {children}
  </StepperPrimitive.Previous>
);

const StepperSkip = ({
  className,
  children = "Skip",
  ...props
}: React.ComponentProps<typeof StepperPrimitive.Skip>) => (
  <StepperPrimitive.Skip
    data-slot="stepper-skip"
    className={controlClassName("ghost", className)}
    {...props}
  >
    {children}
  </StepperPrimitive.Skip>
);

type StepperNextProps = React.ComponentProps<typeof StepperPrimitive.Next> & {
  /** The label on the last step, where Next finishes. @default "Finish" */
  finishLabel?: React.ReactNode;
};

/** Next, or Finish on the last step. It shows a spinner while the step is checked. */
const StepperNext = ({
  className,
  children = "Next",
  finishLabel = "Finish",
  ...props
}: StepperNextProps) => {
  const { finishes, pending } = useStepperSelector(
    (view): Pick<StepperNextState, "finishes" | "pending"> => ({
      finishes: view.state.current === view.flow.last,
      pending:
        view.state.phase.type === "guarding" ||
        view.state.phase.type === "finishing",
    }),
    (a, b) => a.finishes === b.finishes && a.pending === b.pending
  );

  return (
    <StepperPrimitive.Next
      data-slot="stepper-next"
      data-loading={pending ? "" : undefined}
      className={controlClassName("default", className)}
      {...props}
    >
      {pending ? <Spinner size="sm" /> : null}
      {finishes ? finishLabel : children}
    </StepperPrimitive.Next>
  );
};

export {
  Stepper,
  StepperActions,
  StepperContent,
  StepperDescription,
  StepperDots,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperOptional,
  StepperPanel,
  StepperPrevious,
  StepperSkip,
  StepperText,
  StepperTitle,
  StepperTrigger,
};

export { useStepper, useStepperItem } from "@erbium-ui/react/stepper";

export type { StepperDotsProps, StepperNextProps };

export type {
  StepperChangeDetails,
  StepperGuard,
  StepperStep,
} from "@erbium-ui/react/stepper";
