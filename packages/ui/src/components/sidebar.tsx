import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useFormatForAria, useHotkey } from "@tanstack/react-hotkeys";
import type { AnyRouter, RegisteredRouter } from "@tanstack/react-router";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { useIsMobile } from "../hooks/use-is-mobile";
import { updateResizeGlow } from "../lib/resize-glow";
import { cn } from "../lib/utils";
import type { CSSVariableStyle } from "../lib/utils";
import { Button } from "./button";
import { Input } from "./input";
import { Kbd, KbdHint } from "./kbd";
import { linkTarget } from "./link";
import type {
  AnyLinkTargetProps,
  HrefTargetProps,
  LinkTargetProps,
  NoTargetProps,
} from "./link";
import { ScrollArea } from "./scroll-area";
import { Separator } from "./separator";
import {
  Sheet,
  SheetPanel,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "./sheet";
import { Skeleton } from "./skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

const SIDEBAR_DRAG_WIDTH_PROPERTY = "--sidebar-drag-width";
const SIDEBAR_KEYBOARD_SHORTCUT = "Mod+B";

// Resize bounds in pixels. Dragging the rail below half the minimum collapses the sidebar.
const SIDEBAR_MIN_WIDTH = 224;
const SIDEBAR_MAX_WIDTH = 352;

// How far one arrow key press moves a focused rail, and how far the pointer travels before a
// press on the rail becomes a drag instead of a click.
const SIDEBAR_RESIZE_STEP = 16;
const SIDEBAR_DRAG_THRESHOLD = 4;

const sidebarGapVariants = cva(
  "relative w-(--sidebar-rendered-width) bg-transparent transition-[width] duration-panel ease-ui-out group-data-resizing/sidebar-wrapper:transition-none group-data-[collapsible=offcanvas]:w-0 group-data-[side=right]:rotate-180 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        inset:
          "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]",
        sidebar: "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
      },
    },
  }
);

const sidebarContainerVariants = cva(
  "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-rendered-width) transition-[left,right,width] duration-panel ease-ui-out group-data-resizing/sidebar-wrapper:transition-none data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:-left-(--sidebar-rendered-width) data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:-right-(--sidebar-rendered-width) motion-reduce:transition-none md:flex",
  {
    variants: {
      variant: {
        // The inset gap already spaces the sidebar from the viewport and the surface, so its
        // sections add no inline padding of their own and rows line up with the surface's edges.
        inset:
          "p-(--sidebar-inset-gap) [--sidebar-section-inset:0px] group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]",
        sidebar:
          "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:*:data-[slot=sidebar-inner]:carve-end group-data-[side=right]:*:data-[slot=sidebar-inner]:carve-start",
      },
    },
  }
);

/*
 * Sections (header, groups, footer) pad their content from the sidebar's inline edges by
 * `--sidebar-section-inset`: 12px where the sidebar meets the viewport, none inside an inset
 * sidebar, whose gap already does. The fallback also serves the mobile sheet, which portals
 * outside the provider.
 */
const sidebarStyles = {
  group:
    "relative flex w-full min-w-0 flex-col px-(--sidebar-section-inset,--spacing(3)) py-2 group-data-[collapsible=icon]:px-2",
  groupContent: "w-full text-control-sm",
  groupLabel:
    "flex min-h-6 shrink-0 items-center gap-tight rounded-md px-2.5 text-control-sm text-muted-foreground outline-hidden focus-inset focus-visible:bg-sidebar-accent focus-visible:text-sidebar-accent-foreground transition-[margin,opacity] duration-ui ease-ui-out group-data-[collapsible=icon]:-mt-6 group-data-[collapsible=icon]:opacity-0 [&>svg]:size-3 [&>svg]:shrink-0",
  header:
    "flex flex-col gap-related px-(--sidebar-section-inset,--spacing(3)) py-2 group-data-[collapsible=icon]:px-2",
  menu: "flex w-full min-w-0 flex-col gap-joined",
  menuItem: "group/menu-item relative",
} as const;

// Router links mark the current page with `aria-current="page"`.
const sidebarRowStates =
  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent-pressed aria-[current=page]:bg-sidebar-accent-pressed aria-[current=page]:text-sidebar-primary";

const sidebarRowLayout =
  "flex w-full min-w-0 items-center gap-tight overflow-hidden rounded-md px-2.5 text-start font-normal text-sidebar-foreground outline-hidden focus-inset [&>span:last-child]:truncate [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-3.5";

const sidebarMenuButtonVariants = cva(
  [
    sidebarRowLayout,
    sidebarRowStates,
    "peer/menu-button group/menu-button transition-sidebar-size group-has-data-[slot=sidebar-menu-action]/menu-item:pe-8 group-has-data-[slot=sidebar-menu-badge]/menu-item:pe-10 group-has-data-[slot=sidebar-menu-action]/menu-item:group-has-data-[slot=sidebar-menu-badge]/menu-item:pe-16 group-data-[collapsible=icon]:size-control! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0! disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:bg-sidebar-accent-pressed data-open:text-sidebar-accent-foreground group-data-[collapsible=icon]:[&>svg~span:last-child]:sr-only",
  ],
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: {
        default: "touch-target min-h-control py-0.5 text-control",
        lg: "touch-target min-h-control-lg py-0.5 text-control",
        sm: "touch-target min-h-control-sm py-0.5 text-control-sm",
      },
      variant: {
        default: "",
        outline:
          "bg-background shadow-sidebar-outline hover:shadow-sidebar-outline-hover",
      },
    },
  }
);

interface SidebarContextProps {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  /** Width in pixels set by resizing. `undefined` keeps the width from `--sidebar-width`. */
  width: number | undefined;
  setWidth: (width: number | undefined) => void;
  minWidth: number;
  maxWidth: number;
}

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

const useSidebar = () => {
  const context = React.useContext(SidebarContext);

  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
};

const SidebarProvider = ({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  defaultWidth,
  width: widthProp,
  onWidthChange,
  minWidth = SIDEBAR_MIN_WIDTH,
  maxWidth = SIDEBAR_MAX_WIDTH,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Initial width in pixels. Leave unset to use `--sidebar-width`. */
  defaultWidth?: number;
  /** Controlled width in pixels; `undefined` falls back to `--sidebar-width`. */
  width?: number;
  onWidthChange?: (width: number | undefined) => void;
  /** Smallest width the rail can resize to, in pixels. */
  minWidth?: number;
  /** Largest width the rail can resize to, in pixels. */
  maxWidth?: number;
}) => {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  const setOpen = React.useCallback(
    (openState: boolean) => {
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        setUncontrolledOpen(openState);
      }
    },
    [setOpenProp]
  );

  const [uncontrolledWidth, setUncontrolledWidth] =
    React.useState(defaultWidth);

  const width = onWidthChange ? widthProp : (widthProp ?? uncontrolledWidth);

  const setWidth = React.useCallback(
    (nextWidth: number | undefined) => {
      if (onWidthChange) {
        onWidthChange(nextWidth);
      } else {
        setUncontrolledWidth(nextWidth);
      }
    },
    [onWidthChange]
  );

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((current) => !current);
    } else {
      setOpen(!open);
    }
  }, [isMobile, open, setOpen, setOpenMobile]);

  // Toggle the sidebar with Mod+B (Cmd+B on macOS, Ctrl+B elsewhere).
  // `allow` keeps multiple providers from warning when several sidebars coexist.
  // `requireReset` toggles once per press, so holding the keys does not flicker the sidebar.
  useHotkey(SIDEBAR_KEYBOARD_SHORTCUT, toggleSidebar, {
    conflictBehavior: "allow",
    meta: { name: "Toggle sidebar" },
    requireReset: true,
  });

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed";

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      isMobile,
      maxWidth,
      minWidth,
      open,
      openMobile,
      setOpen,
      setOpenMobile,
      setWidth,
      state,
      toggleSidebar,
      width,
    }),
    [
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      width,
      setWidth,
      minWidth,
      maxWidth,
    ]
  );

  const widthStyle: CSSVariableStyle = {
    "--sidebar-width": `${width}px`,
  };

  const wrapperStyle =
    width === undefined ? style : { ...style, ...widthStyle };

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        // Override a width with a class, e.g. `[--sidebar-width:20rem]`; `cn` keeps the last one.
        // `--sidebar-inset-gap` spaces an inset sidebar and its surface from the viewport edges.
        className={cn(
          "group/sidebar-wrapper flex min-h-svh w-full [--sidebar-drag-width:initial] [--sidebar-inset-gap:--spacing(2)] [--sidebar-width-icon:3rem] [--sidebar-width:16rem] has-data-[variant=inset]:bg-sidebar data-resizing:cursor-ew-resize data-resizing:select-none",
          className
        )}
        style={wrapperStyle}
        {...props}
        data-sidebar-wrapper=""
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
};

/* The mobile sheet suspends the provider's shortcut while it is open, so the sheet registers
   it again to close itself with the same keys. */
const SidebarSheetHotkey = ({ onClose }: { onClose: () => void }) => {
  useHotkey(SIDEBAR_KEYBOARD_SHORTCUT, onClose, {
    meta: { name: "Close sidebar" },
    requireReset: true,
  });

  return null;
};

const Sidebar = ({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  dir,
  container,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
  /** Where the mobile sheet portals. Defaults to the body. */
  container?: React.ComponentProps<typeof SheetPanel>["container"];
}) => {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();

  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        className={cn(
          "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetPanel
          container={container}
          dir={dir}
          data-slot="sidebar"
          data-mobile="true"
          className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground duration-ui-slow ease-ui-drawer [--sidebar-width:18rem] [&>button]:hidden"
          side={side}
        >
          <SidebarSheetHotkey
            onClose={() => {
              setOpenMobile(false);
            }}
          />
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 w-full flex-1 flex-col">{children}</div>
        </SheetPanel>
      </Sheet>
    );
  }

  return (
    <div
      className="group peer hidden text-sidebar-foreground [--sidebar-rendered-width:var(--sidebar-drag-width,var(--sidebar-width))] md:block"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        data-slot="sidebar-gap"
        className={cn(sidebarGapVariants({ variant }))}
      />
      <div
        data-slot="sidebar-container"
        data-side={side}
        className={cn(sidebarContainerVariants({ className, variant }))}
        {...props}
        data-sidebar-container=""
      >
        <div
          data-slot="sidebar-inner"
          className="flex size-full flex-col bg-sidebar"
        >
          {children}
        </div>
      </div>
    </div>
  );
};

/** Sidebar frame whose inner panel widens while the sidebar is open. */
const SidebarToggleIcon = ({
  isOpen,
  side,
}: {
  isOpen: boolean;
  side: "left" | "right";
}) => (
  <svg
    aria-hidden="true"
    className={cn(
      "size-3.75 text-muted-foreground rtl:rotate-180",
      side === "right" && "-scale-x-100"
    )}
    data-slot="sidebar-toggle-icon"
    data-state={isOpen ? "open" : "closed"}
    fill="none"
    focusable="false"
    viewBox="0 0 24 24"
  >
    <rect
      height="18"
      rx="4"
      stroke="currentColor"
      strokeWidth="2"
      width="20"
      x="2"
      y="3"
    />
    {/* Scaled rather than resized, so the transition skips layout. */}
    <rect
      className={cn(
        "origin-left transition-[scale] duration-panel ease-ui-out transform-fill motion-reduce:transition-none",
        isOpen ? "scale-x-100" : "scale-x-33"
      )}
      fill="currentColor"
      height="12"
      rx="1"
      width="6"
      x="5"
      y="6"
    />
  </svg>
);

const SidebarTrigger = ({
  className,
  onClick,
  children,
  side = "left",
  hotkeyContainer,
  ...props
}: React.ComponentProps<typeof Button> & { side?: "left" | "right" }) => {
  const { toggleSidebar, isMobile, open, openMobile } = useSidebar();
  const isOpen = isMobile ? openMobile : open;
  const formatForAria = useFormatForAria();
  const tooltipId = React.useId();

  const trigger = (
    <Button
      aria-describedby={tooltipId}
      aria-expanded={isOpen}
      aria-keyshortcuts={formatForAria(SIDEBAR_KEYBOARD_SHORTCUT)}
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn("relative", className)}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      <SidebarToggleIcon isOpen={isOpen} side={side} />
      {children ?? <span className="sr-only">Toggle Sidebar</span>}
      <KbdHint hotkey={SIDEBAR_KEYBOARD_SHORTCUT} container={hotkeyContainer} />
    </Button>
  );

  return (
    <Tooltip>
      <TooltipTrigger render={trigger} />
      <TooltipContent
        id={tooltipId}
        role="tooltip"
        side="bottom"
        container={hotkeyContainer}
      >
        {isOpen ? "Collapse sidebar" : "Expand sidebar"}
        <Kbd hotkey={SIDEBAR_KEYBOARD_SHORTCUT} useSymbols={false} />
      </TooltipContent>
    </Tooltip>
  );
};

const clampWidth = (width: number, minWidth: number, maxWidth: number) =>
  Math.min(Math.max(width, minWidth), maxWidth);

interface RailDrag {
  pointerId: number;
  startX: number;
  startWidth: number;
  // 1 when dragging right widens the sidebar (left side), -1 when it narrows it (right side).
  direction: 1 | -1;
  wrapper: HTMLElement;
  moved: boolean;
  open: boolean;
  width: number;
}

// Slot names can be overridden by compositions such as AppShell.
const railElements = (rail: HTMLElement) => ({
  container: rail.closest<HTMLElement>("[data-sidebar-container]"),
  wrapper: rail.closest<HTMLElement>("[data-sidebar-wrapper]"),
});

const clearRailPreview = (wrapper: HTMLElement) => {
  delete wrapper.dataset.resizing;
  wrapper.style.removeProperty(SIDEBAR_DRAG_WIDTH_PROPERTY);
};

const railSide = (rail: HTMLElement): 1 | -1 =>
  railElements(rail).container?.dataset.side === "right" ? -1 : 1;

/**
 * The sidebar's edge. Dragging it resizes the sidebar between `minWidth` and `maxWidth`, and
 * dragging past half the minimum collapses it; dragging a collapsed sidebar's edge opens it
 * again. A click toggles the sidebar. Focused, it follows the window splitter pattern: arrow
 * keys resize, Home and End jump to the bounds, and Enter toggles.
 */
const SidebarRail = ({
  className,
  title,
  onClick,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  ...props
}: React.ComponentProps<"div">) => {
  const { open, setOpen, toggleSidebar, width, setWidth, minWidth, maxWidth } =
    useSidebar();

  const drag = React.useRef<RailDrag | null>(null);
  const suppressClick = React.useRef(false);
  const railRef = React.useRef<HTMLDivElement>(null);
  const tooltipId = React.useId();
  const [measuredWidth, setMeasuredWidth] = React.useState<number>();

  // Assistive technology hears the width before the first resize too, when only CSS sets it.
  React.useLayoutEffect(() => {
    const container =
      railRef.current && railElements(railRef.current).container;

    if (container) {
      setMeasuredWidth(Math.round(container.getBoundingClientRect().width));
    }

    return () => {
      if (drag.current?.moved === true) {
        clearRailPreview(drag.current.wrapper);
      }

      drag.current = null;
    };
  }, []);

  const currentWidth = width ?? measuredWidth ?? minWidth;

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = drag.current;

    if (!active || active.pointerId !== event.pointerId) {
      return;
    }

    drag.current = null;

    if (active.moved) {
      suppressClick.current = true;
      clearRailPreview(active.wrapper);

      if (active.open) {
        setWidth(active.width);
      }
    }
  };

  const resizeBy = (direction: 1 | -1, delta: number) => {
    if (!open) {
      if (delta * direction > 0) {
        setOpen(true);
      }

      return;
    }

    setWidth(clampWidth(currentWidth + delta * direction, minWidth, maxWidth));
  };

  const rail = (
    <div
      ref={railRef}
      // A focusable window splitter: `hr` is a non-interactive thematic break and cannot take
      // focus, pointer capture, or the resize handlers.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-describedby={tooltipId}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={open ? currentWidth : 0}
      aria-valuetext={open ? `${currentWidth} pixels` : "Collapsed"}
      tabIndex={0}
      data-slot="sidebar-rail"
      onClick={(event) => {
        onClick?.(event);

        if (suppressClick.current) {
          suppressClick.current = false;

          return;
        }

        toggleSidebar();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);

        if (event.defaultPrevented) {
          return;
        }

        const direction = railSide(event.currentTarget);

        // Arrow keys are physical: the side's own arrow narrows the sidebar.
        const step = event.shiftKey
          ? SIDEBAR_RESIZE_STEP * 4
          : SIDEBAR_RESIZE_STEP;

        switch (event.key) {
          case "ArrowRight": {
            resizeBy(direction, step);
            break;
          }

          case "ArrowLeft": {
            resizeBy(direction, -step);
            break;
          }

          case "Home": {
            setWidth(minWidth);
            break;
          }

          case "End": {
            setWidth(maxWidth);
            break;
          }

          case "Enter": {
            toggleSidebar();
            break;
          }

          default: {
            return;
          }
        }

        event.preventDefault();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);

        if (event.defaultPrevented || event.button !== 0 || drag.current) {
          return;
        }

        const { container, wrapper } = railElements(event.currentTarget);

        if (!container || !wrapper) {
          return;
        }

        const startWidth = open ? container.getBoundingClientRect().width : 0;

        suppressClick.current = false;
        updateResizeGlow(event.currentTarget, event.nativeEvent);
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          direction: railSide(event.currentTarget),
          moved: false,
          pointerId: event.pointerId,
          startX: event.clientX,
          width: startWidth,
          open,
          startWidth,
          wrapper,
        };
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);

        if (event.isPrimary) {
          updateResizeGlow(event.currentTarget, event.nativeEvent);
        }

        const active = drag.current;

        if (!active || active.pointerId !== event.pointerId) {
          return;
        }

        const delta = (event.clientX - active.startX) * active.direction;

        if (!active.moved) {
          if (Math.abs(delta) < SIDEBAR_DRAG_THRESHOLD) {
            return;
          }

          active.moved = true;
          active.wrapper.dataset.resizing = "";
        }

        const next = active.startWidth + delta;

        if (next < minWidth / 2) {
          if (active.open) {
            active.open = false;
            setOpen(false);
          }

          return;
        }

        if (!active.open) {
          active.open = true;
          setOpen(true);
        }

        // Write the width straight to the wrapper while dragging, so a drag does not re-render
        // every sidebar consumer on each pointer move. The provider's state follows on release.
        active.width = clampWidth(next, minWidth, maxWidth);
        active.wrapper.style.setProperty(
          SIDEBAR_DRAG_WIDTH_PROPERTY,
          `${active.width}px`
        );
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        finishDrag(event);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        finishDrag(event);
      }}
      onLostPointerCapture={(event) => {
        onLostPointerCapture?.(event);
        finishDrag(event);
      }}
      className={cn(
        "resize-glow absolute inset-y-0 z-20 hidden w-4 touch-none resize-glow-fade-ends transition-all duration-panel ease-ui-out outline-none [--resize-glow-default-spread:22rem] group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:left-[calc(50%-1px)] after:w-0.5 hover:[--resize-glow-opacity:0.4] focus-visible:[--resize-glow-active-opacity:1] focus-visible:after:bg-ring motion-reduce:transition-none sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "cursor-ew-resize",
        "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize rtl:[[data-side=left][data-state=collapsed]_&]:cursor-w-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize rtl:[[data-side=right][data-state=collapsed]_&]:cursor-e-resize",
        "group-data-[collapsible=offcanvas]:translate-x-0 hover:group-data-[collapsible=offcanvas]:bg-sidebar rtl:group-data-[collapsible=offcanvas]:translate-x-0",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-4",
        "group-data-[state=collapsed]:after:bg-ring group-data-[state=collapsed]:after:bg-none group-data-[state=collapsed]:after:mask-none group-data-[state=collapsed]:hover:[--resize-glow-opacity:0.35]",
        "group-data-resizing/sidebar-wrapper:transition-none group-data-resizing/sidebar-wrapper:[--resize-glow-active-opacity:0.65]",
        "[[data-variant=inset][data-state=expanded]_&]:[--resize-glow-inset:calc(var(--sidebar-inset-gap)+0.5rem)] [[data-variant=inset][data-state=expanded]_&]:after:inset-y-(--resize-glow-inset)",
        className
      )}
      {...props}
    />
  );

  return (
    <Tooltip
      disableHoverablePopup
      trackCursorAxis="y"
      onOpenChange={(next, details) => {
        if (next && drag.current) {
          details.cancel();
        }
      }}
    >
      <TooltipTrigger delay={450} render={rail} />
      <TooltipContent
        id={tooltipId}
        role="tooltip"
        side="inline-end"
        sideOffset={6}
        className="flex-col items-start"
      >
        {title === undefined && <span>Drag to resize</span>}
        <div className="flex items-center justify-between gap-related self-stretch">
          <span className={title === undefined ? "opacity-75" : undefined}>
            {title ?? (open ? "Click to collapse" : "Click to expand")}
          </span>
          <Kbd hotkey={SIDEBAR_KEYBOARD_SHORTCUT} useSymbols={false} />
        </div>
      </TooltipContent>
    </Tooltip>
  );
};

/*
 * The main content beside the sidebar. Beside a plain sidebar it shares the page background.
 * Beside an inset sidebar it is the raised content panel: `surface-panel` gives it the panel
 * face, perimeter, catchlight, and drop shadow above the sidebar's canvas, in both themes.
 * When an inset sidebar collapses offcanvas there is no canvas left to raise it above, so the
 * panel eases out to the viewport edges and drops its corners and frame. An icon sidebar stays
 * on screen, so the panel keeps its frame and only takes the gap back at its start edge.
 */
const SidebarInset = ({
  className,
  ...props
}: React.ComponentProps<"main">) => (
  <main
    data-slot="sidebar-inset"
    className={cn(
      "relative flex w-full flex-1 flex-col bg-background transition-[margin,border-radius,box-shadow] duration-panel ease-ui-out group-data-resizing/sidebar-wrapper:transition-none motion-reduce:transition-none",
      "md:peer-data-[variant=inset]:m-(--sidebar-inset-gap) md:peer-data-[variant=inset]:ms-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:surface-panel md:peer-data-[variant=inset]:peer-data-[collapsible=icon]:ms-(--sidebar-inset-gap)",
      "md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:m-0 md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:rounded-none md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:shadow-none",
      className
    )}
    {...props}
  />
);

const SidebarInput = ({
  className,
  ...props
}: React.ComponentProps<typeof Input>) => (
  <Input
    data-slot="sidebar-input"
    className={cn("min-h-control w-full", className)}
    {...props}
  />
);

const SidebarHeader = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-header"
    className={cn(sidebarStyles.header, className)}
    {...props}
  />
);

const SidebarFooter = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-footer"
    className={cn(sidebarStyles.header, "carve-top", className)}
    {...props}
  />
);

const SidebarSeparator = ({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) => (
  <Separator
    data-slot="sidebar-separator"
    variant="inset"
    className={cn("mx-2 w-auto", className)}
    {...props}
  />
);

const SidebarContent = ({
  className,
  children,
  scrollbar = "thin",
  ...props
}: React.ComponentProps<"div"> & {
  scrollbar?: React.ComponentProps<typeof ScrollArea>["scrollbar"];
}) => (
  <ScrollArea
    className="min-h-0 flex-1"
    viewportClassName="overflow-x-hidden!"
    viewportRender={
      <div
        data-slot="sidebar-content"
        className={cn(
          "min-h-0 flex-1 group-data-[collapsible=icon]:overflow-hidden!",
          className
        )}
        {...props}
      />
    }
    contentClassName="flex flex-col gap-0"
    fade="vertical"
    scrollbar={scrollbar}
  >
    {children}
  </ScrollArea>
);

const SidebarGroup = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-group"
    className={cn(sidebarStyles.group, className)}
    {...props}
  />
);

const SidebarGroupLabel = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div"> & React.ComponentProps<"div">) =>
  useRender({
    render,
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(sidebarStyles.groupLabel, className),
      },
      props
    ),
    state: {
      slot: "sidebar-group-label",
    },
  });

const SidebarGroupAction = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) =>
  useRender({
    render,
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "absolute inset-e-4 top-2.5 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground outline-hidden focus-inset transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-accent-foreground md:after:hidden [&>svg]:size-3.5 [&>svg]:shrink-0",
          className
        ),
      },
      props
    ),
    state: {
      slot: "sidebar-group-action",
    },
  });

const SidebarGroupContent = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-group-content"
    className={cn(sidebarStyles.groupContent, className)}
    {...props}
  />
);

const SidebarMenu = ({ className, ...props }: React.ComponentProps<"ul">) => (
  <ul
    data-slot="sidebar-menu"
    className={cn(sidebarStyles.menu, className)}
    {...props}
  />
);

const SidebarMenuItem = ({
  className,
  ...props
}: React.ComponentProps<"li">) => (
  <li
    data-slot="sidebar-menu-item"
    className={cn(sidebarStyles.menuItem, className)}
    {...props}
  />
);

/* Menu rows navigate with Router's own link options (see `link.tsx`): `to` names a route, which
   preloads ahead of the click and marks the current page with `aria-current="page"`; `href`
   names a fully built or external target. Without either the row is a button. */
type SidebarButtonProps = useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> &
  NoTargetProps;

type SidebarRowImplementationProps =
  | SidebarButtonProps
  | HrefTargetProps
  | (AnyLinkTargetProps & Pick<SidebarButtonProps, "render">);

interface SidebarMenuButtonOwnProps extends VariantProps<
  typeof sidebarMenuButtonVariants
> {
  tooltip?: string | React.ComponentProps<typeof TooltipContent>;
}

type SidebarMenuButtonProps = (SidebarButtonProps | HrefTargetProps) &
  SidebarMenuButtonOwnProps;

/** A menu row: a link when given `to`, otherwise a button. */
function SidebarMenuButton(props: SidebarMenuButtonProps): React.ReactElement;

// The link overload restores Router's generics, so `to` and `params` type against the app's
// routes. It follows the button overload, which matches every row without `to`.
function SidebarMenuButton<
  TRouter extends AnyRouter = RegisteredRouter,
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = "",
>(
  props: LinkTargetProps<TRouter, TFrom, TTo, TMaskFrom, TMaskTo> &
    SidebarMenuButtonOwnProps
): React.ReactElement;

function SidebarMenuButton({
  render,
  to,
  href,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: SidebarRowImplementationProps & SidebarMenuButtonOwnProps) {
  const { isMobile, state } = useSidebar();
  const hasTooltip = tooltip !== undefined && tooltip !== "";
  const element = linkTarget({ href, render, to });

  const comp = useRender({
    defaultTagName: "button",
    props: mergeProps(
      {
        className: cn(sidebarMenuButtonVariants({ size, variant }), className),
      },
      props
    ),
    render: hasTooltip ? <TooltipTrigger render={element} /> : element,
    state: {
      size,
      slot: "sidebar-menu-button",
    },
  });

  if (!hasTooltip) {
    return comp;
  }

  // A string tooltip is shorthand for its content.
  const tooltipProps =
    tooltip instanceof Object ? tooltip : { children: tooltip };

  return (
    <Tooltip>
      {comp}
      <TooltipContent
        side="right"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltipProps}
      />
    </Tooltip>
  );
}

const SidebarMenuAction = ({
  className,
  render,
  showOnHover = false,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    showOnHover?: boolean;
  }) =>
  useRender({
    render,
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "absolute inset-e-1 top-1/2 flex aspect-square w-5 -translate-y-1/2 items-center justify-center rounded-md p-0 text-sidebar-foreground outline-hidden focus-inset transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-accent-foreground md:after:hidden [&>svg]:size-3.5 [&>svg]:shrink-0",
          showOnHover &&
            "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-aria-[current=page]/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0",
          className
        ),
      },
      props
    ),
    state: {
      slot: "sidebar-menu-action",
    },
  });

const SidebarMenuBadge = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-menu-badge"
    className={cn(
      "pointer-events-none absolute inset-e-1 top-1/2 flex h-5 max-w-8 min-w-5 -translate-y-1/2 items-center justify-center rounded-md px-1 text-control-sm text-sidebar-foreground tabular-nums select-none group-has-data-[slot=sidebar-menu-action]/menu-item:inset-e-7 group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-aria-[current=page]/menu-button:text-sidebar-accent-foreground",
      className
    )}
    {...props}
  />
);

const SidebarMenuSkeleton = ({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) => {
  // A width between 50 and 90% that varies per skeleton. Derived from the stable id rather
  // than Math.random, so the server and client render the same width.
  const id = React.useId();
  let seed = 0;

  for (const character of id) {
    seed += character.codePointAt(0) ?? 0;
  }

  const skeletonStyle: CSSVariableStyle = {
    "--skeleton-width": `${50 + (seed % 40)}%`,
  };

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      className={cn(
        "flex min-h-control items-center gap-tight rounded-md px-2.5",
        className
      )}
      {...props}
    >
      {showIcon && <Skeleton className="size-3.5 rounded-md" />}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        style={skeletonStyle}
      />
    </div>
  );
};

const SidebarMenuSub = ({
  className,
  ...props
}: React.ComponentProps<"ul">) => (
  <ul
    data-slot="sidebar-menu-sub"
    className={cn(
      "mt-px flex min-w-0 flex-col gap-joined ps-4 group-data-[collapsible=icon]:hidden",
      className
    )}
    {...props}
  />
);

const SidebarMenuSubItem = ({
  className,
  ...props
}: React.ComponentProps<"li">) => (
  <li
    data-slot="sidebar-menu-sub-item"
    className={cn("group/menu-sub-item relative", className)}
    {...props}
  />
);

interface SidebarMenuSubButtonOwnProps {
  size?: "sm" | "md";
}

type SidebarMenuSubButtonProps = (SidebarButtonProps | HrefTargetProps) &
  SidebarMenuSubButtonOwnProps;

/** A submenu row: a link when given `to`, otherwise a button. */
function SidebarMenuSubButton(
  props: SidebarMenuSubButtonProps
): React.ReactElement;

function SidebarMenuSubButton<
  TRouter extends AnyRouter = RegisteredRouter,
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = "",
>(
  props: LinkTargetProps<TRouter, TFrom, TTo, TMaskFrom, TMaskTo> &
    SidebarMenuSubButtonOwnProps
): React.ReactElement;

function SidebarMenuSubButton({
  render,
  to,
  href,
  size = "md",
  className,
  ...props
}: SidebarRowImplementationProps & SidebarMenuSubButtonOwnProps) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps(
      {
        className: cn(
          sidebarRowLayout,
          sidebarRowStates,
          "min-h-control py-0.5 group-data-[collapsible=icon]:hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-control data-[size=sm]:text-control-sm",
          className
        ),
      },
      props
    ),
    render: linkTarget({ href, render, to }),
    state: {
      size,
      slot: "sidebar-menu-sub-button",
    },
  });
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};

export type { SidebarMenuButtonProps, SidebarMenuSubButtonProps };
