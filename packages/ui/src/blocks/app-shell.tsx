import { useMatches } from "@tanstack/react-router";
import type { AnyRouteMatch } from "@tanstack/react-router";
import * as React from "react";

import { Breadcrumb } from "../components/breadcrumb";
import type { BreadcrumbDestination } from "../components/breadcrumb";
import { DrawerIndent, DrawerProvider } from "../components/drawer";
import { SidebarRoot, SidebarTrigger } from "../components/sidebar";
import { Toaster } from "../components/toast";
import { Truncate } from "../components/truncate";
import { useRouterPending } from "../hooks/use-router-pending";
import { cn } from "../lib/utils";

/*
 * Routes describe their own header. `crumb` names the route in the breadcrumb trail and the
 * title; a route named by its data returns `crumb` from its loader instead. `actions` is a
 * component the header renders while the route is the deepest one with actions.
 */
declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    crumb?: string;
    actions?: React.ComponentType;
  }
}

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

// A loader names its route by returning `{ crumb }` alongside its data.
const hasCrumb = (data: unknown): data is { crumb: string } =>
  isObject(data) && "crumb" in data && typeof data.crumb === "string";

const crumbOf = (match: AnyRouteMatch) =>
  hasCrumb(match.loaderData) ? match.loaderData.crumb : match.staticData.crumb;

/**
 * What scrolls. `content`: the shell fills the viewport and only `AppShellContent` scrolls, so
 * the header stays in place, as in an application. `page`: the document scrolls and the surface
 * grows with its content beside the fixed sidebar, as on a documentation site. The browser then
 * owns scrolling: scroll restoration, anchors, find in page, and the mobile toolbar that
 * collapses as the page scrolls.
 */
type AppShellScrollMode = "content" | "page";

const AppShellContext = React.createContext<AppShellScrollMode>("content");

// True inside an AppShell, so a nested shell (a preview inside a documentation page) leaves the
// indent and the toaster to the outer one.
const AppShellFrameContext = React.createContext(false);

interface SidebarState {
  open: boolean;
  width?: number;
}

const defaultSidebarState: SidebarState = { open: true };

// Use the same defaults as the server during hydration, then read the browser's preferences.
const subscribeToHydration = () => () => {
  // The snapshot changes only when React switches from the server to the client.
};

const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const isSidebarState = (value: unknown): value is SidebarState => {
  if (!isObject(value) || !("open" in value)) {
    return false;
  }

  const hasValidWidth = "width" in value ? Number.isFinite(value.width) : true;

  return typeof value.open === "boolean" && hasValidWidth;
};

// Storage can be unavailable (private windows, blocked site data) or hold an older format; the
// shell then starts from its defaults.
const readSidebarState = (storageKey: string): SidebarState => {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? "null"
    );

    return isSidebarState(stored) ? stored : defaultSidebarState;
  } catch {
    // Unreadable or malformed storage is an expected condition, not a fault.
    return defaultSidebarState;
  }
};

const writeSidebarState = (storageKey: string, state: SidebarState) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Without writable storage the state lasts for this visit only, which is the fallback.
  }
};

type AppShellProps = Omit<
  React.ComponentProps<typeof SidebarRoot>,
  | "defaultOpen"
  | "open"
  | "onOpenChange"
  | "defaultWidth"
  | "width"
  | "onWidthChange"
> & {
  scroll?: AppShellScrollMode;
  /** Where the sidebar remembers its open state and width. `null` remembers nothing. */
  storageKey?: string | null;
  /** Initial preferences available to both the server and client. */
  initialSidebarState?: SidebarState;
  onSidebarStateChange?: (state: SidebarState) => void;
  /** Where toasts portal, such as a fullscreen element. Defaults to the body. */
  toastContainer?: React.ComponentProps<typeof Toaster>["container"];
};

/**
 * The persistent frame of an application. Render it once in a layout route, with a
 * `SidebarPanel` beside a `SidebarInset` that holds the header and an `AppShellContent` around
 * `<Outlet />`, so navigating replaces only the content. It is a `SidebarRoot` that remembers
 * the sidebar's open state and width. It also mounts the app-wide parts an app needs once: a
 * `DrawerProvider` with a `DrawerIndent` around the frame, so open drawers inset the page, and
 * a `Toaster` for `toast.add`.
 */
const AppShell = ({
  scroll = "content",
  storageKey = "app-shell",
  initialSidebarState,
  onSidebarStateChange,
  className,
  children,
  toastContainer,
  ...props
}: AppShellProps) => {
  const [override, setOverride] = React.useState<SidebarState>();

  const hydrated = React.useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot
  );

  const savedState = React.useMemo(
    () =>
      hydrated && storageKey !== null
        ? readSidebarState(storageKey)
        : defaultSidebarState,
    [hydrated, storageKey]
  );

  const state = override ?? initialSidebarState ?? savedState;

  const update = (next: SidebarState) => {
    setOverride(next);
    onSidebarStateChange?.(next);

    if (storageKey !== null) {
      writeSidebarState(storageKey, next);
    }
  };

  const nested = React.use(AppShellFrameContext);

  const frame = (
    <AppShellContext value={scroll}>
      <SidebarRoot
        data-slot="app-shell"
        data-scroll={scroll}
        open={state.open}
        onOpenChange={(open) => {
          update({ ...state, open });
        }}
        width={state.width}
        onWidthChange={(width) => {
          update({ ...state, width });
        }}
        className={cn(
          "[--app-shell-header-height:--spacing(12)]",
          scroll === "content" && "h-svh min-h-0 overflow-hidden",
          className
        )}
        {...props}
      >
        {children}
      </SidebarRoot>
    </AppShellContext>
  );

  if (nested) {
    return frame;
  }

  return (
    <AppShellFrameContext value={true}>
      <DrawerProvider>
        <DrawerIndent>{frame}</DrawerIndent>
        <Toaster container={toastContainer} />
      </DrawerProvider>
    </AppShellFrameContext>
  );
};

/* A thin bar along the header's bottom edge while a navigation resolves. The fade-in waits a
   moment, so navigations that resolve quickly never show it. */
const AppShellPendingBar = () => {
  const pending = useRouterPending();

  return (
    <div
      aria-hidden="true"
      data-pending={pending ? "" : undefined}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-primary opacity-0 transition-opacity duration-300 data-pending:animate-pulse data-pending:opacity-100 data-pending:delay-150"
    />
  );
};

/**
 * The optional header at the top of the surface. It holds the sidebar trigger and the
 * navigation progress bar; compose a breadcrumb trail or a title, and the actions, inside it.
 * Leave it out for a surface that is all content, and place a `SidebarTrigger` instead. When
 * the page scrolls, the header sticks to the top of the viewport.
 */
const AppShellHeader = ({
  className,
  children,
  ...props
}: React.ComponentProps<"header">) => {
  const scroll = React.use(AppShellContext);

  return (
    <header
      data-slot="app-shell-header"
      className={cn(
        "relative flex h-(--app-shell-header-height) shrink-0 items-center gap-related carve-bottom px-3",
        scroll === "page" && "sticky top-0 z-10 bg-surface-panel",
        className
      )}
      {...props}
    >
      <SidebarTrigger className="-ms-1" />
      {children}
      <AppShellPendingBar />
    </header>
  );
};

interface Crumb {
  id: string;
  label: string;
  pathname: string;
}

const trimTrailingSlash = (pathname: string) =>
  pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;

/** The active route trail: each match's loader `crumb`, or else its `staticData.crumb`. */
const useAppShellCrumbs = (): readonly Crumb[] => {
  const matches = useMatches();

  return React.useMemo(() => {
    const crumbs: Crumb[] = [];

    for (const match of matches) {
      const label = crumbOf(match);

      if (label !== undefined && label !== "") {
        const pathname = trimTrailingSlash(match.pathname);
        const previous = crumbs.at(-1);

        // A layout and its index route share a path; the deeper route names it.
        if (previous?.pathname === pathname) {
          crumbs.pop();
        }

        crumbs.push({ id: match.id, label, pathname });
      }
    }

    return crumbs;
  }, [matches]);
};

/** The route trail as breadcrumbs: ancestors link back, the current route is the page. */
const AppShellBreadcrumbs = ({
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof Breadcrumb>,
  "items" | "currentPage" | "children"
>) => {
  const crumbs = useAppShellCrumbs();

  const items = React.useMemo(
    () =>
      crumbs.slice(0, -1).map((crumb): BreadcrumbDestination => ({
        id: crumb.id,
        label: crumb.label,
        // The matched path is already resolved, so its params are filled in.
        to: crumb.pathname,
      })),
    [crumbs]
  );

  const current = crumbs.at(-1);

  if (current === undefined) {
    return null;
  }

  return (
    <Breadcrumb
      data-slot="app-shell-breadcrumbs"
      items={items}
      currentPage={current.label}
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  );
};

/** The current route's crumb as the page heading. */
const AppShellTitle = ({
  className,
  ...props
}: Omit<React.ComponentProps<"h1">, "children">) => {
  const current = useAppShellCrumbs().at(-1);

  if (current === undefined) {
    return null;
  }

  return (
    <Truncate
      data-slot="app-shell-title"
      // oxlint-disable-next-line jsx-a11y/heading-has-content -- `Truncate` renders the heading with `current.label` as its children.
      render={<h1 />}
      tooltip={{ side: "bottom" }}
      className={cn("flex-1 text-control", className)}
      {...props}
    >
      {current.label}
    </Truncate>
  );
};

/**
 * The header's trailing controls: the deepest route's `staticData.actions`, then `children`
 * for actions every route shares.
 */
const AppShellActions = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const matches = useMatches();

  const match = matches.findLast(
    (candidate) => candidate.staticData.actions !== undefined
  );

  const RouteActions = match?.staticData.actions;

  return (
    <div
      data-slot="app-shell-actions"
      className={cn(
        "ms-auto flex shrink-0 items-center gap-related",
        className
      )}
      {...props}
    >
      {RouteActions !== undefined && match !== undefined && (
        <RouteActions key={match.id} />
      )}
      {children}
    </div>
  );
};

/**
 * The region for routed content. In a content-scrolling shell it is the scroll container:
 * Router restores its scroll position per entry when the router enables `scrollRestoration`,
 * and listing `[data-slot="app-shell-content"]` in the router's `scrollToTopSelectors` starts a
 * new page at the top. In a page-scrolling shell the window scrolls and Router handles it
 * without either. The region is `aria-busy` while a navigation resolves, since the previous
 * page stays on screen until the next one is ready.
 *
 * The pane scrolls natively, standing in for the document's scroller. Pages lay out against it as
 * a fixed-height flex column: a full-height view, such as a chat with its composer, sets
 * `min-h-0 flex-1` and scrolls itself, while other pages overflow the pane. `ScrollArea` would
 * wrap them in a content box that grows with its children, so a full-height view would grow too.
 */
const AppShellContent = ({
  className,
  ...props
}: React.ComponentProps<"div">) => {
  const scroll = React.use(AppShellContext);
  const pending = useRouterPending();
  const scrolls = scroll === "content";

  return (
    <div
      data-slot="app-shell-content"
      data-scroll-restoration-id={scrolls ? "app-shell-content" : undefined}
      aria-busy={pending || undefined}
      className={cn(
        "relative flex-1",
        scrolls && "min-h-0 overflow-y-auto overscroll-contain",
        className
      )}
      {...props}
    />
  );
};

export {
  AppShell,
  AppShellActions,
  AppShellBreadcrumbs,
  AppShellContent,
  AppShellHeader,
  AppShellTitle,
  useAppShellCrumbs,
};

export type { AppShellProps, AppShellScrollMode };
