---
title: "App Shell"
description: "The persistent application frame around a sidebar: a header read from routes and the content region."
---

## Usage

Render the shell once, in a layout route, around `<Outlet />`. The shell is a thin frame: a `SidebarRoot` that reads the header from the routes. The drawer indent and the toaster are app-wide, so they go in the root route around it. The sidebar itself is composed from [Sidebar](/docs/components/sidebar) parts, so the same rows work in a settings dialog or a settings page.

```tsx
import {
  AppShell,
  AppShellActions,
  AppShellBreadcrumbs,
  AppShellContent,
  AppShellHeader,
} from "@erbium/ui/blocks/app-shell";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRail,
  SidebarSection,
} from "@erbium/ui/components/sidebar";

// routes/_app.tsx
export const Route = createFileRoute("/_app")({
  component: () => (
    <AppShell>
      <SidebarPanel variant="inset">
        <SidebarHeader>{/* brand */}</SidebarHeader>
        <SidebarNav label="Main">
          <SidebarSection>
            <SidebarList>
              <SidebarItem>
                <SidebarItemLink to="/inbox">
                  <Icon name="inbox" />
                  <SidebarItemLabel>Inbox</SidebarItemLabel>
                </SidebarItemLink>
              </SidebarItem>
            </SidebarList>
          </SidebarSection>
        </SidebarNav>
        <SidebarFooter>{/* account menu */}</SidebarFooter>
        <SidebarRail />
      </SidebarPanel>
      <SidebarInset>
        <AppShellHeader>
          <AppShellBreadcrumbs />
          <AppShellActions />
        </AppShellHeader>
        <AppShellContent>
          <Outlet />
        </AppShellContent>
      </SidebarInset>
    </AppShell>
  ),
});
```

## Anatomy

```text
AppShell                      a SidebarRoot: open state, width, Mod+B
├── SidebarPanel              from Sidebar: rows, sections, views
└── SidebarInset              from Sidebar: the raised surface
    ├── AppShellHeader        optional: sidebar trigger, progress bar
    │   ├── AppShellBreadcrumbs | AppShellTitle
    │   └── AppShellActions
    └── AppShellContent       scrolling region for <Outlet />
```

## App-wide parts

The shell is one layout among the app's routes, so it does not mount what every page needs. Mount these once in the root route, where pages outside the shell, such as a sign-in or Not found page, get them too:

```tsx
// routes/__root.tsx
<DrawerProvider>
  <DrawerIndent>
    <Outlet />
  </DrawerIndent>
  <Toaster />
</DrawerProvider>
```

- `DrawerProvider` and `DrawerIndent` from [Drawer](/docs/components/drawer). The indent wraps the shell, so any drawer opened inside it scales the page back behind it. The fixed desktop sidebar follows the indent's `--drawer-indent-top` offset, so it stays in view when the page has scrolled.
- `Toaster` from [Toast](/docs/components/toast), for notifications created with `toast.add`. It follows an element into fullscreen, where the browser hides everything else.

## Without a header

The header is optional. Leave it out when pages carry their own titles, as a documentation site does. The header is where the sidebar trigger lives, so place `SidebarTrigger` yourself, for example in a bar shown only on mobile. Beside a panel that never collapses, the trigger hides on desktop and opens the sheet on mobile.

```tsx
<SidebarInset>
  <div className="flex items-center justify-between md:hidden">
    <Brand />
    <SidebarTrigger />
  </div>
  <AppShellContent>
    <Outlet />
  </AppShellContent>
</SidebarInset>
```

## Sidebar state

`AppShell` takes `SidebarRoot`'s state props. Without them, the sidebar starts open at its default width and forgets changes, which suits previews and sites whose panel never collapses.

To remember the sidebar, the app saves it wherever it likes and passes it back as `defaultOpen` and `defaultWidth`. The shell keeps its own state and reports each change to `onOpenChange` and `onWidthChange`. Cookies reach the server, so a server-rendered app paints the saved width on the first frame. With TanStack Start, read them in the layout route's loader:

```tsx
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

const readCookie = createIsomorphicFn()
  .server((name: string) => getCookie(name))
  .client((name: string) => /* parse document.cookie */);

export const Route = createFileRoute("/_app")({
  loader: () => ({
    sidebarOpen: readCookie("sidebar-open") !== "false",
    sidebarWidth: Number(readCookie("sidebar-width")) || undefined,
  }),
  component: () => {
    const { sidebarOpen, sidebarWidth } = Route.useLoaderData();

    return (
      <AppShell
        defaultOpen={sidebarOpen}
        defaultWidth={sidebarWidth}
        onOpenChange={(open) => saveCookie("sidebar-open", open)}
        onWidthChange={(width) => saveCookie("sidebar-width", width)}
      >
        {/* … */}
      </AppShell>
    );
  },
});
```

How the sidebar collapses is the panel's choice: `<SidebarPanel collapsible="none">` keeps it open on desktop, with no rail and no desktop trigger, for documentation sites. Every panel is a sheet on mobile, and the sheet closes when a navigation lands on a new path.

## Header from routes

The header reads the active route matches, so pages do not build their own headers.

- **Crumbs**: a route names itself with `staticData: { crumb: "Projects" }`. A route named by its data returns `crumb` from its loader, and the name is ready when the route renders:

  ```tsx
  export const Route = createFileRoute("/_app/projects/$projectId")({
    loader: async ({ params }) => {
      const project = await fetchProject(params.projectId);
      return { crumb: project.name, project };
    },
  });
  ```

  A layout and its index route share a path, so the deeper one names it.

- **Breadcrumbs or a title**: `AppShellBreadcrumbs` shows the trail, with ancestors linking back and overflow folding into a menu. `AppShellTitle` shows only the current crumb as the page heading. Compose one of them with the actions inside the header:

  ```tsx
  <AppShellHeader>
    <AppShellTitle />
    <AppShellActions>
      <AccountMenu />
    </AppShellActions>
  </AppShellHeader>
  ```

  Pass `onRename` to either to edit the current page's name in place. The name comes from the route, so update the loader's data at once and then save it.

- **Actions**: a route sets `staticData: { actions: ProjectActions }`, and `AppShellActions` renders the deepest route's actions. Children of `AppShellActions` render on every route. Actions are components outside the page, so state they share with the page belongs in search params or a query, not in page state.

## Navigation

Rows, sections, row menus and settings views are [Sidebar](/docs/components/sidebar) parts. `SidebarItemLink` takes Router's link options, so destinations stay typed and preload ahead of the click. For settings pages, wrap the panel's content in `SidebarViews` with a value derived from the route, and give the settings view a `SidebarBack` to the app.

## Loading and scrolling

While a navigation resolves, a thin bar along the header's bottom edge fades in after a short delay, so quick navigations show nothing. Use a route's `pendingComponent` with the measured `Skeleton` for content that is not known yet.

When only the content scrolls (the default), `AppShellContent` carries `data-scroll-restoration-id`, so Router restores its scroll position per entry when the router sets `scrollRestoration: true`. Add `'[data-slot="app-shell-content"]'` to the router's `scrollToTopSelectors` so a new page starts at the top, since the window itself does not scroll. The region is `aria-busy` while a navigation resolves.

## Scrolling

`scroll="content"` (the default) fills the viewport and scrolls only `AppShellContent`, so the header stays in place, as in an application.

`scroll="page"` scrolls the document instead, as on a documentation site. The sidebar stays fixed, the surface grows with its content, and a header sticks to the top of the viewport. The browser owns scrolling, so Router's window scroll restoration, anchor links, and the mobile toolbar that collapses on scroll work without setup, and `scrollToTopSelectors` is not needed.

```tsx
<AppShell scroll="page">
  <SidebarPanel collapsible="none">{/* … */}</SidebarPanel>
```

## Layout

With `scroll="content"` the shell fills the viewport (`h-svh`) and the surface fills the remaining height, so the header stays in place and only the content scrolls. The header is `--app-shell-header-height` tall, which follows the sidebar's `--sidebar-header-height` (40px), so the brand in the panel's header and the page's header share a line.

The sidebar sits on the page canvas (`bg-sidebar`) and the surface is a `surface-panel`: the panel face, perimeter, and drop shadow raise it above the canvas in both themes. On mobile the surface fills the screen with the same panel face. `--sidebar-inset-gap` (default `--spacing(2)`) sets the space around the sidebar and between the surface and the viewport; set it on `AppShell` for a roomier frame.
