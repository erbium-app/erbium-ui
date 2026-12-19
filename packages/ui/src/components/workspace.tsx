import * as React from "react";
import { TabCloseButton, Workspace as Panes } from "react-resizable-panels";
import type { TabDropTarget, WorkspaceProps } from "react-resizable-panels";

import { cn } from "#lib/utils";

import { Chip, ChipRemove } from "./chip";
import type { ChipProps, ChipRemoveProps } from "./chip";
import { ResizableHandle } from "./resizable";

/*
 * Tabbed panes side by side, on the `Workspace` of react-resizable-panels, which owns the model,
 * dragging and keyboard behavior. Erbium UI presents it: tabs are chips and separators are the
 * resizable handle.
 */

/** Panes sit side by side, so a drop that would stack one above another is refused. */
const isStackedDrop = ({ target }: { target: TabDropTarget }) => {
  if ("region" in target) {
    return target.region === "top" || target.region === "bottom";
  }

  return (
    "edge" in target && (target.edge === "top" || target.edge === "bottom")
  );
};

const renderHandle = () => <ResizableHandle />;

/*
 * The drop indicator is one element for the whole drag, so it glides between panes and halves. The
 * preview rides tilted above the pointer, leaving the space it points at in view.
 */
const defaultClassNames = {
  dragPreview:
    "z-50 flex max-w-56 -translate-x-1/2 -translate-y-[calc(100%+var(--space-related))] rotate-3 items-center gap-tight rounded-md surface-overlay px-2 py-tight text-control-sm whitespace-nowrap",
  dropIndicator:
    "m-1 rounded-lg border-2 border-ring bg-ring/15 transition-[inset,opacity] duration-panel ease-ui-out motion-reduce:transition-none",
};

const Workspace = <TabData, TabsetData = unknown>({
  className,
  classNames,
  disableDrop = isStackedDrop,
  renderSeparator = renderHandle,
  ...props
}: WorkspaceProps<TabData, TabsetData>) => {
  // The panes re-render for a new `classNames` object, so it changes only when the caller's does.
  const mergedClassNames = React.useMemo(
    () => ({ ...defaultClassNames, ...classNames }),
    [classNames]
  );

  return (
    <Panes<TabData, TabsetData>
      data-slot="workspace"
      className={cn(
        "size-full **:data-tab-content:size-full **:data-tab-content:overflow-auto **:data-tab-list:flex **:data-tab-list:min-w-0 **:data-tab-list:flex-1 **:data-tab-list:scrollbar-none **:data-tab-list:gap-tight **:data-tab-list:overflow-x-auto **:data-tab-list:p-1 **:data-tab-panels:min-h-0 **:data-tab-panels:flex-1 **:data-tabset:flex **:data-tabset:size-full **:data-tabset:min-h-0 **:data-tabset:min-w-0 **:data-tabset:flex-col **:data-tabset-header:flex **:data-tabset-header:shrink-0 **:data-tabset-header:carve-bottom",
        className
      )}
      classNames={mergedClassNames}
      disableDrop={disableDrop}
      renderSeparator={renderSeparator}
      {...props}
    />
  );
};

type WorkspaceTabProps = ChipProps & {
  "data-tab-selected"?: boolean | string;
};

/**
 * A tab's trigger. Spread the props `renderTab` passes onto it, which make it a tab, and compose a
 * `ChipMedia`, a `ChipLabel` and a `WorkspaceTabClose` inside.
 */
const WorkspaceTab = ({ className, ...props }: WorkspaceTabProps) => (
  <Chip
    variant={props["data-tab-selected"] === undefined ? "subtle" : "outline"}
    className={cn(
      "relative max-w-48 min-w-20 cursor-default focus-inset select-none data-tab-dragging:opacity-50",
      // Where a dragged tab lands: a line on the leading or trailing edge, inside the scrolled list.
      "data-drop-after:after:absolute data-drop-after:after:inset-y-0.5 data-drop-after:after:inset-e-0 data-drop-after:after:w-0.5 data-drop-after:after:rounded-full data-drop-after:after:bg-ring data-drop-before:before:absolute data-drop-before:before:inset-y-0.5 data-drop-before:before:inset-s-0 data-drop-before:before:w-0.5 data-drop-before:before:rounded-full data-drop-before:before:bg-ring",
      className
    )}
    {...props}
  />
);

/**
 * Closes its tab. It shows on the selected tab, and on others under the pointer. The keyboard
 * closes the focused tab with Delete, so the button stays out of the tab order.
 */
const WorkspaceTabClose = ({ className, ...props }: ChipRemoveProps) => (
  <ChipRemove
    // The library's button, so a close reaches `onBeforeModelChange` and `disableClose` hides it.
    render={<TabCloseButton />}
    tabIndex={-1}
    visibility="hover"
    className={cn(
      "hover-capable:group-data-tab-selected/chip:opacity-100",
      className
    )}
    {...props}
  />
);

export { isStackedDrop, Workspace, WorkspaceTab, WorkspaceTabClose };

export type { WorkspaceTabProps };

export type {
  TabNode,
  WorkspaceModel,
  WorkspaceModelInput,
  WorkspaceProps,
} from "react-resizable-panels";
