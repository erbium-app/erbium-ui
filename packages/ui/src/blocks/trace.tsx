import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import type { ComponentProps } from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "#components/collapsible";
import { RotatingChevron } from "#components/stateful-icon";
import { animateItems } from "#lib/animate-layout";
import { skeletonIgnore } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

/**
 * The state of the work a row reports, in TanStack AI's words, so a part's `state` passes
 * straight through: a tool call's `ToolCallState`, and `streaming` for work without one, such as
 * thinking. A row with no input yet is dimmed, one at work shimmers, and one that failed is red.
 */
type TraceStatus =
  | "awaiting-input"
  | "input-streaming"
  | "input-complete"
  | "approval-requested"
  | "approval-responded"
  | "streaming"
  | "complete"
  | "error";

const working = new Set<TraceStatus | undefined>([
  "input-streaming",
  "input-complete",
  "approval-responded",
  "streaming",
]);

/**
 * A list of rows. It also lays out any trigger or link that wraps a `TraceLine`, so a row reads
 * the same whether it is text, a link or a button. Rows added as work goes on animate in.
 */
const Trace = ({ className, ref, ...props }: ComponentProps<"div">) => (
  <div
    ref={useMergedRefs(ref, animateItems)}
    data-slot="trace"
    className={cn(
      "flex w-full min-w-0 flex-col gap-related *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:rounded-sm *:has-[>[data-slot=trace-line]]:text-start",
      className
    )}
    {...props}
  />
);

/**
 * One row: an icon and a title. It is a span, so it is neither a button nor a tab stop; wrap it in
 * a trigger or a link to make it do something.
 */
const TraceLine = ({
  className,
  status,
  ref,
  ...props
}: ComponentProps<"span"> & {
  /** The state of the work the row reports. */
  status?: TraceStatus;
}) => (
  <span
    // A leading indicator that goes away fades where it was, and the title slides into its place.
    ref={useMergedRefs(ref, animateItems)}
    data-slot="trace-line"
    data-status={status}
    data-working={working.has(status) ? "" : undefined}
    className={cn(
      "flex w-fit max-w-full min-w-0 items-center gap-related text-caption text-muted-foreground transition-colors duration-ui-fast in-[a:hover,button:hover]:text-foreground data-working:*:data-[slot=trace-title]:shimmer data-[status=awaiting-input]:opacity-60 data-[status=error]:text-error data-[status=error]:in-[a:hover,button:hover]:text-error motion-reduce:transition-none",
      className
    )}
    {...props}
  />
);

/**
 * A decorative icon slot, hidden from assistive tech. Before the title it names the action; after
 * it, it is the indicator.
 */
const TraceIcon = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="trace-icon"
    aria-hidden="true"
    className={cn(
      "flex size-4 shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ms-1",
      className
    )}
    {...props}
  />
);

/** One sentence on one line. It truncates, and shimmers while its row is running. */
const TraceTitle = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="trace-title"
    className={cn("min-w-0 truncate motion-reduce:shimmer-none", className)}
    {...props}
  />
);

/** Secondary text after the title, such as a count or a duration. It does not truncate. */
const TraceDescription = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="trace-description"
    className={cn("shrink-0 text-metadata tabular-nums", className)}
    {...props}
  />
);

type TraceCollapsibleProps = Omit<ComponentProps<typeof Collapsible>, "open"> &
  (
    | { open?: undefined }
    | {
        open: boolean;
        onOpenChange: NonNullable<
          ComponentProps<typeof Collapsible>["onOpenChange"]
        >;
      }
  );

/** A row that expands. A controlled `open` needs `onOpenChange`, so the reader can still toggle it. */
const TraceCollapsible = ({ className, ...props }: TraceCollapsibleProps) => (
  <Collapsible
    data-slot="trace-collapsible"
    className={cn("flex w-full min-w-0 flex-col", className)}
    {...props}
  />
);

/** The button that opens and closes the row. Put a `TraceLine` inside; it adds the chevron. */
const TraceCollapsibleTrigger = ({
  className,
  children,
  ...props
}: ComponentProps<typeof CollapsibleTrigger>) => (
  <CollapsibleTrigger
    data-slot="trace-collapsible-trigger"
    className={cn(
      "flex w-fit max-w-full min-w-0 items-center gap-tight rounded-sm text-start text-muted-foreground transition-colors duration-ui-fast hover:text-foreground has-data-[status=error]:text-error motion-reduce:transition-none data-disabled:pointer-events-none data-disabled:opacity-50 data-disabled:has-data-working:opacity-100 data-disabled:*:data-[slot=trace-icon]:invisible",
      className
    )}
    {...props}
  >
    {children}
    <TraceIcon {...skeletonIgnore}>
      <RotatingChevron />
    </TraceIcon>
  </CollapsibleTrigger>
);

/**
 * The detail of a row that expands, set in from the row behind a carved rail under its icon.
 * `keepMounted` keeps nested rows' open state while it is closed.
 */
const TraceCollapsibleContent = ({
  className,
  children,
  ...props
}: ComponentProps<typeof CollapsibleContent>) => (
  <CollapsibleContent data-slot="trace-collapsible-content" {...props}>
    <div
      data-slot="trace-collapsible-content-inner"
      className={cn(
        "ms-1.75 mt-2 mb-1 min-w-0 carve-start ps-4 pe-1 text-caption wrap-break-word text-muted-foreground",
        className
      )}
    >
      {children}
    </div>
  </CollapsibleContent>
);

export {
  Trace,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceDescription,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
};

export type { TraceCollapsibleProps, TraceStatus };
