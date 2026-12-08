import { useMatches } from "@tanstack/react-router";
import type { AnyRouteMatch } from "@tanstack/react-router";
import * as React from "react";

import { Breadcrumb } from "../components/breadcrumb";
import type { BreadcrumbDestination } from "../components/breadcrumb";
import { SidebarRoot, SidebarTrigger } from "../components/sidebar";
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

interface AppShellSidebar {
  open: boolean;
  /** Width in pixels; unset uses `--sidebar-width`. */
  width?: number;
}

const sidebarCookieName = "app-shell-sidebar";
const sidebarCookieMaxAge = 60 * 60 * 24 * 365;
const sidebarCookiePattern = /(?:^|;\s*)app-shell-sidebar=(?<value>[^;]*)/u;

/**
 * The sidebar state an earlier visit saved, read from a `Cookie` header or `document.cookie`.
 * Call it in the layout route's loader, so the server renders the saved width on the first paint.
 */
const readAppShellSidebar = (cookies: string): AppShellSidebar => {
  const [state, rawWidth] =
    sidebarCookiePattern.exec(cookies)?.groups?.value?.split(":") ?? [];

  const width = Number(rawWidth);

  return {
    open: state !== "closed",
    width: Number.isFinite(width) && width > 0 ? width : undefined,
  };
};

const saveAppShellSidebar = ({ open, width }: AppShellSidebar) => {
  const value = `${open ? "open" : "closed"}:${width ?? ""}`;
  // oxlint-disable-next-line unicorn/no-document-cookie -- persist synchronously so an immediate reload includes the new state.
  document.cookie = `${sidebarCookieName}=${value}; Path=/; Max-Age=${sidebarCookieMaxAge}; SameSite=Lax`;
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
  /**
   * The saved sidebar state from `readAppShellSidebar`. The shell starts from it and saves each
   * change back to its cookie. Without it, the sidebar starts open and remembers nothing.
   */
  sidebar?: AppShellSidebar;
};

/**
 * The persistent frame of an application. Render it once in a layout route, with a
 * `SidebarPanel` beside a `SidebarInset` that holds the header and an `AppShellContent` around
 * `<Outlet />`, so navigating replaces only the content. It is a `SidebarRoot` that can remember
 * the sidebar's open state and width. App-wide parts, the drawer indent and the toaster, belong
 * in the root route around it, so pages outside the shell have them too.
 */
const AppShell = ({
  scroll = "content",
  sidebar,
  className,
  ...props
}: AppShellProps) => {
  const [state, setState] = React.useState<AppShellSidebar>(
    sidebar ?? { open: true }
  );

  const update = (next: AppShellSidebar) => {
    setState(next);

    if (sidebar !== undefined) {
      saveAppShellSidebar(next);
    }
  };

  return (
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
          // The header is as tall as the band the sidebar centres its own header in, so they align.
          "[--app-shell-header-height:var(--sidebar-header-height)]",
          scroll === "content" && "h-svh min-h-0 overflow-hidden",
          className
        )}
        {...props}
      />
    </AppShellContext>
  );
};

/* The header's bottom edge lights up while a navigation resolves, with the same glow as the
   sidebar's resize edge: a soft highlight sweeping along the line, never a recoloured border. */
const AppShellPendingBar = () => {
  const pending = useRouterPending();

  return (
    <div
      aria-hidden="true"
      data-pending={pending ? "" : undefined}
      className="pending-glow absolute inset-x-0 bottom-px h-px"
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
        "relative flex h-(--app-shell-header-height) shrink-0 items-center gap-related carve-bottom px-2",
        scroll === "page" && "sticky top-0 z-10 bg-surface-panel",
        className
      )}
      {...props}
    >
      <SidebarTrigger />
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
  readAppShellSidebar,
  useAppShellCrumbs,
};

export type { AppShellProps, AppShellScrollMode, AppShellSidebar };
