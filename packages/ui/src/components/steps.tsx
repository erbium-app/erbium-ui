import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import {
  stepsItemVariants,
  stepsStatusTransition,
  stepsTitleOffset,
  stepsVariants,
} from "../classes/steps";
import { skeletonBlock, skeletonKnown } from "../lib/skeleton-hints";
import { cn } from "../lib/utils";
import { Icon } from "./icon";

type StepsOrientation = "horizontal" | "vertical";

type StepsStatus = "complete" | "current" | "upcoming";

/** Read by the items and lines of `Steps` and of `Stepper`, which are laid out the same way. */
const StepsOrientationContext =
  React.createContext<StepsOrientation>("vertical");

const StepsStatusContext = React.createContext<StepsStatus | undefined>(
  undefined
);

type StepsProps = Omit<
  React.ComponentProps<"ol">,
  "reversed" | "start" | "type"
> & {
  /** @default "vertical" */
  orientation?: StepsOrientation;
};

/**
 * A sequence to follow or to look at: instructions, or how far along something is. It shows steps
 * and holds no state; a flow the user moves through is a `Stepper`. Steps number themselves.
 */
const Steps = ({
  className,
  orientation = "vertical",
  ...props
}: StepsProps) => (
  <StepsOrientationContext value={orientation}>
    <ol
      data-slot="steps"
      data-orientation={orientation}
      className={cn(stepsVariants({ orientation }), className)}
      {...props}
    />
  </StepsOrientationContext>
);

/** The line from a step to the next one. Every item draws its own, and the last one hides it. */
const StepsLine = ({
  className,
  filled = false,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  /** The step is behind the reader, so its line is drawn in. */
  filled?: boolean;
}) => {
  const orientation = React.use(StepsOrientationContext);
  const [lastFilled, setLastFilled] = React.useState(filled);
  const [drawing, setDrawing] = React.useState(false);

  // Set while rendering, so the steps beside the line see it in the commit that changes them.
  if (filled !== lastFilled) {
    setLastFilled(filled);
    setDrawing(true);
  }

  const settle = () => {
    setDrawing(false);
  };

  return (
    <span
      aria-hidden="true"
      data-slot="steps-line"
      data-drawing={drawing ? "" : undefined}
      data-filled={filled ? "" : undefined}
      {...skeletonKnown}
      className={cn(
        "pointer-events-none overflow-hidden rounded-full [li:last-child>&]:hidden",
        orientation === "horizontal"
          ? "mt-[calc(var(--steps-marker)/2-1px)] h-0.5 min-w-4 flex-1 carve-top"
          : "absolute start-[calc(var(--steps-marker)/2-1px)] top-[calc(var(--steps-marker)+var(--space-tight))] bottom-(--space-tight) w-0.5 carve-start",
        className
      )}
      {...props}
    >
      <span
        data-slot="steps-line-fill"
        onTransitionCancel={settle}
        onTransitionEnd={settle}
        className={cn(
          "block size-full rounded-full bg-foreground/50 transition-transform duration-ui-slow ease-ui-move motion-reduce:transition-none",
          // Drawn from its own step towards the next, and back when the step is reopened.
          orientation === "horizontal"
            ? "origin-left rtl:origin-right"
            : "origin-top",
          !filled && (orientation === "horizontal" ? "scale-x-0" : "scale-y-0")
        )}
      />
    </span>
  );
};

type StepsItemProps = React.ComponentProps<"li"> & {
  /**
   * Where the step is in a process under way. Leave it out for instructions, which have no
   * progress to show.
   */
  status?: StepsStatus;
};

/** One step: a `StepsMarker` beside a `StepsContent`. */
const StepsItem = ({
  children,
  className,
  status,
  ...props
}: StepsItemProps) => {
  const orientation = React.use(StepsOrientationContext);

  return (
    <StepsStatusContext value={status}>
      <li
        data-slot="steps-item"
        data-status={status}
        aria-current={status === "current" ? "step" : undefined}
        className={cn(
          stepsItemVariants({ orientation }),
          orientation === "vertical" && "gap-x-group",
          className
        )}
        {...props}
      >
        {children}
        <StepsLine filled={status === "complete"} />
      </li>
    </StepsStatusContext>
  );
};

/**
 * The step's mark: its number, or a check once it is complete. Children replace both, such as an
 * icon. The fill says where the reader is, so only the current step is solid.
 */
const StepsMarker = ({
  children,
  className,
  ...props
}: React.ComponentProps<"span">) => {
  const status = React.use(StepsStatusContext);

  // Left empty, the marker draws its number from the list's counter.
  const mark =
    status === "complete" ? (
      <>
        <Icon name="check" />
        <span className="sr-only">Completed</span>
      </>
    ) : null;

  return (
    <span
      data-slot="steps-marker"
      data-status={status}
      {...skeletonBlock}
      className={cn(
        "flex size-(--steps-marker) shrink-0 items-center justify-center rounded-avatar bg-muted text-control-sm text-foreground tabular-nums select-none",
        stepsStatusTransition,
        "empty:before:content-[counter(steps)] [&_svg:not([class*='size-'])]:size-3.5",
        "data-[status=current]:bg-primary data-[status=current]:text-primary-foreground data-[status=upcoming]:text-muted-foreground",
        className
      )}
      {...props}
    >
      {children ?? mark}
    </span>
  );
};

/** Everything beside the marker: a title, then anything the step needs. */
const StepsContent = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="steps-content"
    // Beside a horizontal line, the line takes the slack instead.
    className={cn(
      "min-w-0",
      React.use(StepsOrientationContext) === "vertical" && "flex-1",
      className
    )}
    {...props}
  />
);

/** The step's name, level with its marker. Render it as a heading where the page needs one. */
const StepsTitle = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) => {
  const status = React.use(StepsStatusContext);

  return useRender({
    render,
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "text-control wrap-break-word text-foreground",
          status === "upcoming" && "text-muted-foreground",
          stepsStatusTransition,
          stepsTitleOffset,
          className
        ),
      },
      props
    ),
    state: { slot: "steps-title", status },
  });
};

/** Secondary text under the title. */
const StepsDescription = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="steps-description"
    className={cn(
      "text-caption wrap-break-word text-muted-foreground",
      className
    )}
    {...props}
  />
);

export {
  Steps,
  StepsContent,
  StepsDescription,
  StepsItem,
  StepsLine,
  StepsMarker,
  StepsOrientationContext,
  StepsTitle,
};

export type { StepsItemProps, StepsOrientation, StepsProps, StepsStatus };
