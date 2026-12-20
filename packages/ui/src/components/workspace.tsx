import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import * as React from "react";
import {
  TabCloseButton,
  useParentTab,
  useParentTabState,
  useParentWorkspace,
  Workspace as Panes,
} from "react-resizable-panels";
import type {
  DisableDropArgs,
  TabDropTarget,
  TabNode,
  TabsetNode,
  WorkspaceModel,
  WorkspaceProps,
} from "react-resizable-panels";

import { animateLayout } from "#lib/animate-layout";
import { cn } from "#lib/utils";

import { Chip, ChipLabel, ChipRemove } from "./chip";
import type { ChipProps, ChipRemoveProps } from "./chip";
import { ContextMenuContent } from "./context-menu";
import { useDirection } from "./direction";
import { Editable, EditableInput, EditablePreview } from "./editable";
import { MenuItem } from "./menu";
import type { MenuPopupProps } from "./menu";
import { ResizableHandle } from "./resizable";
import { Truncate } from "./truncate";

/*
 * Tabbed panes side by side, on the `Workspace` of react-resizable-panels, which owns the model,
 * dragging and keyboard behavior. Erbium UI presents it: tabs are chips and separators are the
 * resizable handle, and a tab's context menu renames, closes and moves it.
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

const maxPanes = 2;

/** A layout's panes, from start to end. */
const panesOf = <TabData, TabsetData = unknown>({
  root,
}: WorkspaceModel<TabData, TabsetData>) => {
  const panesIn = (
    node: WorkspaceModel<TabData, TabsetData>["root"]
  ): TabsetNode<TabData, TabsetData>[] =>
    node.type === "split" ? node.children.flatMap(panesIn) : [node];

  return panesIn(root);
};

/** A drop that would open a third pane is refused. */
const isExtraPaneDrop = ({
  model,
  source,
  tab,
  tabset,
  target,
}: Pick<DisableDropArgs, "model" | "source" | "tab" | "target"> &
  Partial<Pick<DisableDropArgs, "tabset">>) => {
  // Into a tab list or the middle of a pane, nothing new opens.
  if (!("edge" in target) && !("region" in target)) {
    return false;
  }

  if ("region" in target && target.region === "center") {
    return false;
  }

  const panes = panesOf(model);

  // A pane dragged whole, or by its only tab, leaves no pane behind.
  const emptied =
    source === "local" &&
    (tabset !== undefined ||
      panes.some(
        ({ tabs }) => tabs.length === 1 && tabs.at(0)?.id === tab?.id
      ));

  return panes.length - (emptied ? 1 : 0) >= maxPanes;
};

/** Two panes side by side, at most. */
const isRefusedDrop = (args: DisableDropArgs) =>
  isStackedDrop(args) || isExtraPaneDrop(args);

const renderHandle = () => <ResizableHandle />;

/**
 * A title in the preview that follows the pointer, faded where it runs out of room. Use it in
 * `renderDragPreview` and for the `preview` of `startExternalDrag`: a bare string overflows.
 */
const WorkspaceDragTitle = ({ children }: { children: React.ReactNode }) => (
  <Truncate variant="fade">{children}</Truncate>
);

const renderTitlePreview = (tab: TabNode) => (
  <WorkspaceDragTitle>{tab.title ?? tab.id}</WorkspaceDragTitle>
);

// A dragged pane counts the tabs that come with the selected one.
const renderPanePreview = (pane: TabsetNode) => {
  const selected =
    pane.tabs.find((tab) => tab.id === pane.selectedId) ?? pane.tabs[0];

  return (
    <>
      <WorkspaceDragTitle>
        {selected?.title ?? selected?.id ?? pane.id}
      </WorkspaceDragTitle>
      {pane.tabs.length > 1 && (
        <span className="shrink-0">+{pane.tabs.length - 1}</span>
      )}
    </>
  );
};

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

/* Panes side by side come in order in their splits, so the first one needs no tracking. */
const LeadingSlot = ({ children }: { children: React.ReactNode }) => (
  <div
    data-slot="workspace-leading"
    className="order-first flex shrink-0 items-center ps-1.25 [[data-split]>:not(:first-child)_&]:hidden"
  >
    {children}
  </div>
);

const Workspace = <TabData, TabsetData = unknown>({
  className,
  classNames,
  disableDrop = isRefusedDrop,
  leading,
  renderDragPreview,
  renderSeparator = renderHandle,
  renderTabsetDragPreview,
  renderTabsetToolbar,
  ...props
}: WorkspaceProps<TabData, TabsetData> & {
  /**
   * Shown at the start of the first pane's tabs, such as a sidebar toggle or window controls.
   * Keep it stable: the panes render again when it changes.
   */
  leading?: React.ReactNode;
}) => {
  // The panes re-render for a new `classNames` object, so it changes only when the caller's does.
  const mergedClassNames = React.useMemo(
    () => ({ ...defaultClassNames, ...classNames }),
    [classNames]
  );

  const renderToolbar = React.useMemo(
    () =>
      leading === undefined
        ? renderTabsetToolbar
        : (pane: TabsetNode<TabData, TabsetData>) => (
            <>
              <LeadingSlot>{leading}</LeadingSlot>
              {renderTabsetToolbar?.(pane)}
            </>
          ),
    [leading, renderTabsetToolbar]
  );

  return (
    <Panes<TabData, TabsetData>
      data-slot="workspace"
      className={cn(
        "size-full **:data-tab-content:size-full **:data-tab-content:overflow-auto **:data-tab-list:flex **:data-tab-list:min-w-0 **:data-tab-list:flex-1 **:data-tab-list:scrollbar-none **:data-tab-list:gap-tight **:data-tab-list:overflow-x-auto **:data-tab-list:p-1.25 **:data-tab-panels:min-h-0 **:data-tab-panels:flex-1 **:data-tabset:flex **:data-tabset:size-full **:data-tabset:min-h-0 **:data-tabset:min-w-0 **:data-tabset:flex-col **:data-tabset-header:flex **:data-tabset-header:shrink-0 **:data-tabset-header:items-center **:data-tabset-header:carve-bottom **:data-tabset-header:pb-0.5 **:data-tabset-toolbar:items-center **:data-tabset-toolbar:pe-1.25",
        // The leading slot sits in the header itself, to come before the tabs.
        leading !== undefined && "**:data-tabset-toolbar:contents",
        className
      )}
      classNames={mergedClassNames}
      disableDrop={disableDrop}
      renderDragPreview={renderDragPreview ?? renderTitlePreview}
      renderSeparator={renderSeparator}
      renderTabsetToolbar={renderToolbar}
      // A caller's tab preview also stands for a dragged pane.
      renderTabsetDragPreview={
        renderTabsetDragPreview ??
        (renderDragPreview ? undefined : renderPanePreview)
      }
      {...props}
    />
  );
};

interface WorkspaceTabContextValue {
  tab: TabNode;
  title: string;
  renaming: boolean;
  setRenaming: (renaming: boolean) => void;
  /** Called by the rename row: renaming waits for its menu to close and release focus. */
  requestRename: () => void;
  /** Starts a requested rename, and reports whether there was one. */
  startRequestedRename: () => boolean;
}

const WorkspaceTabContext =
  React.createContext<WorkspaceTabContextValue | null>(null);

const useWorkspaceTab = (part: string) => {
  const context = React.use(WorkspaceTabContext);

  if (context === null) {
    throw new Error(`${part} must be rendered within <WorkspaceTab>.`);
  }

  return context;
};

/**
 * Holds one tab's rename state, shared by its title and its menu. It renders no element: compose
 * a `ContextMenu` with a `WorkspaceTabTrigger` and a `WorkspaceTabMenuContent` inside.
 */
const WorkspaceTab = ({
  tab,
  fallbackTitle,
  children,
}: {
  tab: TabNode;
  /** Shown until the tab is named, such as a title that is still arriving. Defaults to its id. */
  fallbackTitle?: string;
  children: React.ReactNode;
}) => {
  const [renaming, setRenaming] = React.useState(false);
  const renameRequested = React.useRef(false);

  const title = tab.title ?? fallbackTitle ?? tab.id;

  const context = React.useMemo(
    () => ({
      tab,
      title,
      renaming,
      setRenaming,
      requestRename: () => {
        renameRequested.current = true;
      },
      startRequestedRename: () => {
        const requested = renameRequested.current;

        if (requested) {
          renameRequested.current = false;
          setRenaming(true);
        }

        return requested;
      },
    }),
    [tab, title, renaming]
  );

  return <WorkspaceTabContext value={context}>{children}</WorkspaceTabContext>;
};

type WorkspaceTabTriggerProps = ChipProps & {
  "data-tab-selected"?: boolean | string;
};

const animateTabs = animateLayout({ items: "collapse" });

/*
 * A closed tab folds away while the others close in. The list is the library's, so it is found
 * through its tabs.
 */
const animateTabList = (tab: HTMLElement) => {
  const release = animateTabs(tab.parentElement);

  return () => {
    release?.();
    queueMicrotask(() => {
      // Still drawn while it leaves, but no longer one of the tabs the library finds.
      if (!tab.isConnected) {
        delete tab.dataset.tab;
      }
    });
  };
};

/* A ref with a cleanup is never called with `null`. */
const tabListRef = (tab: HTMLElement | null) =>
  tab ? animateTabList(tab) : undefined;

/**
 * The element that is the tab. Spread the props `renderTab` passes onto it, and compose a
 * `ChipMedia`, a `WorkspaceTabTitle` and a `WorkspaceTabClose` inside.
 */
const WorkspaceTabTrigger = ({
  className,
  ref,
  size = "lg",
  onKeyDown,
  ...props
}: WorkspaceTabTriggerProps) => {
  const { setRenaming } = useWorkspaceTab("WorkspaceTabTrigger");
  const tabRef = useMergedRefs(ref, tabListRef);

  return (
    <Chip
      ref={tabRef}
      size={size}
      variant={props["data-tab-selected"] === undefined ? "subtle" : "outline"}
      revealed={props["data-tab-selected"] !== undefined}
      className={cn(
        "relative max-w-48 min-w-20 cursor-pointer focus-inset select-none data-tab-dragging:opacity-50",
        /*
         * The surface tints a hovered tab already, so an unselected one drops the chip's own fill.
         * Clicking the selected tab does nothing, so the pointer leaves its face as it is.
         */
        props["data-tab-selected"] === undefined
          ? "hover:bg-transparent"
          : "[--surface-hover-tint:transparent]",
        // Where a dragged tab lands: a line on the leading or trailing edge, inside the scrolled list.
        "data-drop-after:after:absolute data-drop-after:after:inset-y-0.5 data-drop-after:after:inset-e-0 data-drop-after:after:w-0.5 data-drop-after:after:rounded-full data-drop-after:after:bg-ring data-drop-before:before:absolute data-drop-before:before:inset-y-0.5 data-drop-before:before:inset-s-0 data-drop-before:before:w-0.5 data-drop-before:before:rounded-full data-drop-before:before:bg-ring",
        className
      )}
      onKeyDown={(event) => {
        // Keys from the rename field or the close button are theirs.
        if (event.key === "F2" && event.target === event.currentTarget) {
          event.preventDefault();
          setRenaming(true);
        }

        onKeyDown?.(event);
      }}
      {...props}
    />
  );
};

/** The tab's title. A double click, F2 on the tab, or the menu's rename row edits it in place. */
const WorkspaceTabTitle = (
  props: Omit<React.ComponentProps<typeof ChipLabel>, "children">
) => {
  const { tab, title, renaming, setRenaming } =
    useWorkspaceTab("WorkspaceTabTitle");

  const workspace = useParentWorkspace();
  // The tab to focus again when a key ends renaming; a blur has already moved focus elsewhere.
  const returnFocus = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!renaming) {
      returnFocus.current?.focus();
      returnFocus.current = null;
    }
  }, [renaming]);

  if (!renaming) {
    return (
      <ChipLabel
        onDoubleClick={() => {
          setRenaming(true);
        }}
        {...props}
      >
        {title}
      </ChipLabel>
    );
  }

  return (
    <Editable
      editing
      value={title}
      className="min-w-0 flex-1"
      onEditingChange={setRenaming}
      onSubmit={(value) => {
        const next = value.trim();

        if (next !== "" && next !== title) {
          workspace?.updateTab(tab.id, { title: next });
        }
      }}
    >
      <EditablePreview />
      <EditableInput
        aria-label="Tab name"
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "Escape") {
            returnFocus.current =
              event.currentTarget.closest<HTMLElement>('[role="tab"]');
          }
        }}
        // The field keeps the browser's own menu, for cut, copy and paste.
        onContextMenu={(event) => {
          event.stopPropagation();
        }}
      />
    </Editable>
  );
};

/** The menu of a tab. Compose the tab's rows, and any of your own, inside. */
const WorkspaceTabMenuContent = (props: MenuPopupProps) => {
  const { startRequestedRename } = useWorkspaceTab("WorkspaceTabMenuContent");

  // Returning `false` leaves focus alone, for the rename field to take.
  return (
    <ContextMenuContent finalFocus={() => !startRequestedRename()} {...props} />
  );
};

type WorkspaceTabItemProps = React.ComponentProps<typeof MenuItem>;

const WorkspaceTabRenameItem = ({
  onClick,
  ...props
}: WorkspaceTabItemProps) => {
  const { requestRename } = useWorkspaceTab("WorkspaceTabRenameItem");

  return (
    <MenuItem
      onClick={(event) => {
        onClick?.(event);
        requestRename();
      }}
      {...props}
    >
      Rename
    </MenuItem>
  );
};

/** Closes the tab, as its close button does. Hidden for a tab that cannot be closed. */
const WorkspaceTabCloseItem = (props: WorkspaceTabItemProps) => (
  <MenuItem
    nativeButton
    render={<TabCloseButton aria-label="Close" />}
    {...props}
  >
    Close
  </MenuItem>
);

const usePaneTabs = () => {
  const tab = useParentTab();
  const tabsetId = useParentTabState()?.tabsetId;
  const workspace = useParentWorkspace();
  const panes = workspace ? panesOf(workspace.getModel()) : [];

  return {
    tab,
    tabsetId,
    workspace,
    panes,
    tabs: panes.find(({ id }) => id === tabsetId)?.tabs ?? [],
  };
};

/**
 * Closes the other tabs of the pane, keeping those with `disableClose`. It closes through the
 * workspace's imperative API, which does not consult `onBeforeModelChange`: call
 * `event.preventDefault()` in `onClick` to keep tabs with unsaved work.
 */
const WorkspaceTabCloseOthersItem = ({
  onClick,
  ...props
}: WorkspaceTabItemProps) => {
  const { tab, tabs, workspace } = usePaneTabs();

  const others = tabs.filter(
    (other) => other.id !== tab?.id && other.disableClose !== true
  );

  return (
    <MenuItem
      disabled={others.length === 0}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          for (const other of others) {
            workspace?.closeTab(other.id);
          }
        }
      }}
      {...props}
    >
      Close others
    </MenuItem>
  );
};

/** Moves the tab beside its own pane: into a new pane at the end side, or into the other one. */
const WorkspaceTabMoveToSideItem = ({
  onClick,
  ...props
}: WorkspaceTabItemProps) => {
  const { tab, tabs, tabsetId, panes, workspace } = usePaneTabs();
  const state = useParentTabState();
  const direction = useDirection();

  const other =
    panes.length < maxPanes
      ? undefined
      : panes.find(({ id }) => id !== tabsetId);

  return (
    <MenuItem
      // With one pane, its only tab has nothing to move away from.
      disabled={
        (other === undefined && tabs.length < 2) ||
        state?.isDragDisabled === true
      }
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented && tab && tabsetId !== undefined) {
          workspace?.moveTab(
            tab.id,
            other === undefined
              ? {
                  tabsetId,
                  region: direction === "rtl" ? "left" : "right",
                }
              : { tabsetId: other.id, region: "center" }
          );
        }
      }}
      {...props}
    >
      Move to the side
    </MenuItem>
  );
};

/**
 * Closes its tab. It shows on the selected tab, and on others under the pointer; pass
 * `visibility="always"` to show it on every tab. The keyboard closes the focused tab with Delete,
 * so the button stays out of the tab order.
 */
const WorkspaceTabClose = ({ label = "Close", ...props }: ChipRemoveProps) => {
  const { title } = useWorkspaceTab("WorkspaceTabClose");

  return (
    <ChipRemove
      // The library's button, so a close reaches `onBeforeModelChange` and `disableClose` hides it.
      render={<TabCloseButton />}
      tabIndex={-1}
      visibility="hover"
      label={label}
      aria-label={`${label} ${title}`}
      {...props}
    />
  );
};

export {
  isExtraPaneDrop,
  isStackedDrop,
  maxPanes,
  panesOf,
  Workspace,
  WorkspaceDragTitle,
  WorkspaceTab,
  WorkspaceTabClose,
  WorkspaceTabCloseItem,
  WorkspaceTabCloseOthersItem,
  WorkspaceTabMenuContent,
  WorkspaceTabMoveToSideItem,
  WorkspaceTabRenameItem,
  WorkspaceTabTitle,
  WorkspaceTabTrigger,
};

export type { WorkspaceTabTriggerProps };

// What an application needs to drive a workspace and restore a saved layout.
export {
  normalizeWorkspaceModel,
  useParentWorkspace,
  useWorkspaceRef,
} from "react-resizable-panels";

export type {
  TabDropTarget,
  TabNode,
  TabsetNode,
  WorkspaceImperativeHandle,
  WorkspaceModel,
  WorkspaceModelInput,
  WorkspaceProps,
} from "react-resizable-panels";
