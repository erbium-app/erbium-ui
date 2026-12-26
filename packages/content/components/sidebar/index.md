---
title: "Sidebar"
description: "Navigation beside the main content: a collapsible, resizable panel, rows with menus, and views."
---

## Usage

**Import:** `@erbium/ui/components/sidebar`

The sidebar has three layers, and each works without the one above it:

- **Frame**: `SidebarRoot`, `SidebarPanel`, `SidebarInset`, `SidebarRail` and `SidebarTrigger` place a collapsible, resizable panel beside the page, and a sheet on mobile.
- **Navigation**: `SidebarNav`, `SidebarSection`, `SidebarList` and `SidebarItem` lay out rows. They need no frame, so a settings dialog or a settings page lists its panes with the same rows.
- **Views**: `SidebarViews`, `SidebarView` and `SidebarBack` swap the panel's navigation, such as the app's pages for its settings, with a row back.

```tsx
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarItemMenu,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRail,
  SidebarRoot,
  SidebarSection,
  SidebarSectionContent,
  SidebarSectionTrigger,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarRoot>
      <SidebarPanel>
        <SidebarHeader>{/* brand */}</SidebarHeader>
        <SidebarNav label="Main">
          <SidebarSection>
            <SidebarSectionTrigger>Projects</SidebarSectionTrigger>
            <SidebarSectionContent>
              <SidebarList>
                {projects.map((project) => (
                  <SidebarItem key={project.id} value={project.id}>
                    <SidebarItemLink
                      to="/projects/$projectId"
                      params={{ projectId: project.id }}
                    >
                      <SidebarItemLabel>{project.name}</SidebarItemLabel>
                    </SidebarItemLink>
                    <SidebarItemMenu>
                      <MenuList>
                        <MenuItem onClick={() => rename(project)}>
                          Rename
                        </MenuItem>
                        <MenuItem variant="error">Delete</MenuItem>
                      </MenuList>
                    </SidebarItemMenu>
                  </SidebarItem>
                ))}
              </SidebarList>
            </SidebarSectionContent>
          </SidebarSection>
        </SidebarNav>
        <SidebarFooter>{/* account menu */}</SidebarFooter>
        <SidebarRail />
      </SidebarPanel>
      <SidebarInset>
        <SidebarTrigger />
        {children}
      </SidebarInset>
    </SidebarRoot>
  );
}
```

In an app built on TanStack Router, [App Shell](/docs/blocks/app-shell) is a `SidebarRoot` that also reads the header from the routes.

## Composition

```text
SidebarRoot                    open state, width, Mod+B
├── SidebarPanel               side, variant, collapsible; a sheet on mobile
│   ├── SidebarHeader
│   ├── SidebarNav             scrolling <nav> landmark
│   │   └── SidebarSection     a named group; collapsible with a trigger
│   │       ├── SidebarSectionLabel | SidebarSectionTrigger
│   │       ├── SidebarSectionAction
│   │       └── SidebarSectionContent
│   │           └── SidebarList
│   │               └── SidebarItem
│   │                   ├── SidebarItemLink | SidebarItemButton
│   │                   │   ├── icon
│   │                   │   └── SidebarItemLabel
│   │                   ├── SidebarItemBadge
│   │                   ├── SidebarItemAction
│   │                   ├── SidebarItemMenu         ⋯ and right-click
│   │                   ├── SidebarItemContextMenu  right-click only
│   │                   └── SidebarItemPreview      a card beside the panel
│   ├── SidebarFooter
│   └── SidebarRail
├── SidebarInset               the page beside the panel
└── SidebarTrigger
```

`SidebarViews` holds `SidebarView`s inside the panel, each with its own header, nav and footer.

## Rows

A row is a `SidebarItem` holding one main control and optional trailing parts.

- `SidebarItemLink` takes TanStack Router's link options: `to`, `params`, `search`, `hash` and `activeOptions` type against your routes, the route preloads before the click, and Router marks the current page with `aria-current="page"`. `href` takes a fully built or external URL.
- `SidebarItemButton` runs an action or selects a pane. `active` marks it as the current row.
- An icon goes inside the main control, before the label. It says what the row is, or with a [Matrix](/docs/blocks/matrix), what it is doing, and it stays visible in a collapsed icon panel. In a list, give every row an icon or none, so the labels line up.
- `SidebarItemLabel` fades out where it runs out of room and shows the whole label in a tooltip.
- `SidebarItemBadge` shows passive metadata at the row's end, such as a count.

The main control's hit area covers the whole row, so a press anywhere on the row activates it, and the row shows the focus ring. Its trailing controls sit above it.

`size="lg"` leads a row with a 32px mark, such as a team's logo or an avatar, over two lines of text. An even inset surrounds the mark, easing away in a collapsed icon panel, where the mark fills the row's square. A `RotatingChevron` at the end turns while the menu is open.

A row's main control can open a menu, as a team switcher or a user menu does. A row with a context menu is that menu's trigger, so put such menus in rows that have none:

```tsx
<SidebarItem>
  <Menu>
    <SidebarItemButton render={<MenuTrigger />} size="lg">
      <LogoLoader />
      <span className="grid min-w-0 flex-1">
        <SidebarItemLabel>Erbium</SidebarItemLabel>
        <span className="truncate text-metadata text-muted-foreground">
          Enterprise
        </span>
      </span>
      <RotatingChevron />
    </SidebarItemButton>
    <MenuContent align="start">{/* teams */}</MenuContent>
  </Menu>
</SidebarItem>
```

## Previews

`SidebarItemPreview` shows a preview of the row's destination in a [hover card](/docs/components/hover-card) beside the panel, such as a page's summary or a chat's transcript. It opens while the pointer rests on the row or the row holds keyboard focus, and renders nothing in place. `className` sizes the card:

```tsx
<SidebarItem>
  <SidebarItemLink to="/chats/$chatId" params={{ chatId: chat.id }}>
    <SidebarItemLabel>{chat.title}</SidebarItemLabel>
  </SidebarItemLink>
  <SidebarItemPreview className="w-80">
    <ChatPreview chat={chat} />
  </SidebarItemPreview>
  <SidebarItemMenu>{/* actions */}</SidebarItemMenu>
</SidebarItem>
```

A nav's rows share one card. Once it shows, moving to another row moves the card there at once, without waiting again. Moving diagonally into the card across other rows keeps it on its row. The card sits past the panel's edge, level with the row, so it covers neither the row's controls nor the scrollbar. Its content mounts only while it shows, so a preview that fetches loads as it opens.

The card gives way to everything else in the sidebar:

- It closes as soon as the nav scrolls, and opens again only once the nav is still, so it never follows a row out of view. Scrolling inside the card keeps it open.
- A row's ⋯ menu or context menu closes it, and it stays closed while either is open.
- Collapsing or expanding the panel and switching views close it.
- It replaces the label's tooltips, the full name of a cut-off label and the name in a collapsed icon panel, since the card names the row too.

Keep the content supplementary and available at the destination. Screen readers and touch screens never reach the card, and the mobile sheet shows none. Rows need a `SidebarNav` to show previews.

## Row actions and menus

`SidebarItemAction` is a single button, such as "Pin"; name it with `aria-label`. `SidebarItemMenu` is the row's "More actions" button. Its content, written as inside `MenuContent`, opens from the ⋯ button and from a right-click or long-press on the row. Screen readers hear the button as "More actions" followed by the row's label.

Where the pointer hovers, these controls float over the end of the label and show while the row is hovered, holds keyboard focus or has a menu open. The label fades under them and a badge steps aside, so the row never reflows. On touch screens they stay in the row and always show. A collapsed icon panel hides them.

Each menu's content can differ. `SidebarItemContextMenu` gives the right-click menu its own content, or with `disabled` leaves right-click to the browser. A row with neither keeps the browser's own context menu. Both take `searchable`, which filters the actions with `MenuSearch`:

```tsx
<SidebarItemMenu searchable>
  <MenuSearch />
  <MenuEmpty />
  <MenuList>{/* many actions */}</MenuList>
</SidebarItemMenu>
<SidebarItemContextMenu>
  <MenuList>
    <MenuItem>Open in new tab</MenuItem>
  </MenuList>
</SidebarItemContextMenu>
```

`value` on `SidebarItem` identifies the row among its siblings, such as a record's id.

## Sections

`SidebarSection` groups rows under a `SidebarSectionLabel`, which names the group. Put a `SidebarSectionTrigger` in its place to make the section collapse; it is open by default, and takes `open`, `defaultOpen` and `onOpenChange`. Wrap the rows in `SidebarSectionContent` so they collapse with it. `SidebarSectionAction` adds a button at the end of the label, such as "New project", shown on hover.

## Views

`SidebarViews` shows the `SidebarView` whose `value` matches its own. A full settings page derives the value from the route, so the app's sidebar shows the settings rows while a settings page is open, and `SidebarBack` leads back:

```tsx
const view = useLocation({
  select: (location) =>
    location.pathname.startsWith("/settings") ? "settings" : "app",
});

<SidebarViews value={view}>
  <SidebarView value="app">
    <SidebarNav label="Main">{/* … */}</SidebarNav>
  </SidebarView>
  <SidebarView value="settings">
    <SidebarHeader>
      <SidebarBack to="/">Back to app</SidebarBack>
    </SidebarHeader>
    <SidebarNav label="Settings">{/* … */}</SidebarNav>
  </SidebarView>
</SidebarViews>;
```

A view later in the order slides in from the inline end and an earlier one from the start. Hidden views stay mounted, so they keep their scroll position and section state. Without `to` or `href`, `SidebarBack` is a button.

Under TanStack Router with `scrollRestoration`, Router restores each nav's scroll position per history entry. It finds a nav by its place in the page unless `scrollRestorationId` names it. Name a nav when the layout around it changes between pages, and give each nav its own id, since views keep every nav mounted.

## SidebarRoot

| Name | Type | Description |
| --- | --- | --- |
| `defaultOpen` | `boolean` | Initial open state. Defaults to `true`. |
| `open` | `boolean` | Controlled open state. |
| `onOpenChange` | `(open: boolean) => void` | Called when the open state changes. |
| `defaultWidth` | `number` | Initial width in pixels. Unset uses `--sidebar-width`. |
| `width` | `number` | Controlled width in pixels. |
| `onWidthChange` | `(width: number) => void` | Called when a resize ends. |
| `minWidth` / `maxWidth` | `number` | Resize bounds. Default 224 and 352. |

Without `open` or `width`, the root keeps its own state and still reports each change, so saving the sidebar needs only the `default` props and the callbacks.

`Mod+B` toggles the sidebar. Each `SidebarRoot` is its own TanStack Hotkeys scope, so when several sidebars are mounted only one toggles: a sidebar inside another wins, and among siblings the one mounted last. Under TanStack Router, the mobile sheet closes when a navigation lands on a new path.

## SidebarPanel

| Name | Type | Description |
| --- | --- | --- |
| `side` | `"left" \| "right"` | The physical side the panel sits on, in either direction. The page keeps its place beside it wherever the panel appears in the markup. |
| `variant` | `"sidebar" \| "inset"` | `inset` sets the page on a raised surface beside the panel. |
| `collapsible` | `"offcanvas" \| "icon" \| "none"` | How it collapses on desktop. `none` keeps it open, with no rail and a trigger only on mobile. |
| `container` | `HTMLElement` | Where the mobile sheet portals. |

In `icon` mode a collapsed panel shows only the rows' icons, and each row names itself in a tooltip.

## SidebarNav

| Name | Type | Description |
| --- | --- | --- |
| `label` | `string` | Names the navigation landmark, such as "Main" or "Settings". |
| `scrollRestorationId` | `string` | Names the nav's scroller for Router's scroll restoration. Unset, Router finds it by its place in the page. |

## SidebarItemPreview

| Name | Type | Description |
| --- | --- | --- |
| `children` | `ReactNode` | The card's content. It mounts only while the card shows. |
| `className` | `string` | Classes for the card, such as its width. |

## useSidebar

Reads the frame's state inside a `SidebarRoot`: `state`, `open`, `setOpen`, `openMobile`, `setOpenMobile`, `isMobile`, `toggleSidebar`, `width`, `setWidth`, and the panel's `side`, `variant` and `collapsible`.

```tsx
const { toggleSidebar } = useSidebar();
```

## SidebarRail

`SidebarRail` is the panel's edge. Drag it to resize the panel between `minWidth` and `maxWidth`; dragging past half the minimum collapses it, and dragging a collapsed panel's edge opens it again. A click toggles the panel.

The rail is a focusable window splitter: the arrow keys resize it (Shift moves further), Home and End jump to the bounds, and Enter toggles the panel. Leave the rail out for a panel that should not resize.

The panel follows the pointer and the keys directly, without easing. While a drag is in progress the root carries `data-resizing`, and collapsing or opening the panel by dragging lands at once too. The new width reaches `onWidthChange` when the pointer is released.

## Motion

Opening and closing slides the panel over `duration-panel` (300ms) on `ease-ui-out`, `cubic-bezier(0.23, 1, 0.32, 1)`, which starts fast and settles without a linear tail. With the `inset` variant the page surface moves its leading margin on the same curve, so it lands with the panel instead of snapping at the end. The mobile sheet uses `ease-ui-drawer`. Views slide on the same curve.

Only opening and closing moves the frame. Resizing the window, crossing the mobile breakpoint or setting a new `--sidebar-width` lands at once, so a width can depend on the viewport or change in a media query. The panel and the page transition one number, `--sidebar-reveal`, from 0 (collapsed) to 1, and compute their geometry from it.

Rows added to or removed from a `SidebarList` after it mounts animate, and so do sections in a `SidebarNav`. The rows after the change slide into place over `duration-ui-slow` (240ms) on `ease-ui-move`, and the list's height eases on the same curve, so the sections below follow instead of jumping. A new row fades in on `ease-ui-out` once its neighbours have made room, and rows added together arrive one after another. A removed row fades out where it was over `duration-ui-fast` (120ms). If a removal shortens a scrolled list, the scroll position eases with it. A change made by typing, such as filtering the rows, lands at once; pressing Enter animates like a click.

Give each row a stable `key`. When a row isn't ready to open, disable its link and its `SidebarItemMenu` instead of rendering different parts, so it stays the same element and animates only once.

Under `prefers-reduced-motion` nothing moves: the panel and views switch at once, and added rows only fade in.

## Theming

The sidebar uses its own CSS variables, defined for light and dark themes in `@erbium/ui/globals.css`. Override them to theme the sidebar separately from the rest of the app.

| Variable                       | Use                                   |
| ------------------------------ | ------------------------------------- |
| `--sidebar`                    | Sidebar background.                   |
| `--sidebar-foreground`         | Default text and icon color.          |
| `--sidebar-primary`            | Text of the current row.              |
| `--sidebar-primary-foreground` | Text on `--sidebar-primary`.          |
| `--sidebar-accent`             | Hovered row and open menu background. |
| `--sidebar-accent-pressed`     | Pressed and current row background.   |
| `--sidebar-accent-foreground`  | Text on the accent backgrounds.       |
| `--sidebar-border`             | Borders and separators.               |
| `--sidebar-ring`               | Focus ring.                           |

## Styling

The panel is the `group/sidebar`, so style content for a collapsed icon panel with `group-data-[collapsible=icon]/sidebar:`.

Collapsing only narrows the panel, which clips its content: rows keep their padding, so icons stay in place while the width animates. Keep your own header and footer content to the same rule. Start it at the rows' icons, keep text on one line, and fade what should not show rather than removing it from the layout:

```tsx
<span className="whitespace-nowrap transition-opacity group-data-[collapsible=icon]/sidebar:opacity-0">
  ada@erbium.app
</span>
```

Every dimension follows from one column, as wide as a large control (32px), the size of a brand mark or an avatar. Rows inset their content by `--sidebar-item-inset` to centre a 14px icon in that column. The panel pads its content by `--space-related` in both variants, so the icon panel, `--sidebar-width-icon`, is the column plus that padding on both sides (48px).

The header at the top of the panel centres its first row in a band `--sidebar-header-height` tall, the column plus `--space-tight` above and below (40px) and the height of the app shell's header, so the brand lines up with the page's header in both the `sidebar` and `inset` variants. Give a page header of your own `h-(--sidebar-header-height)` and `px-2` to line up with it: the padding centres a small icon button such as `SidebarTrigger` in the band. Place a 32px brand mark at the header's edge, without padding, so it centres over the rows' icons and fills the icon panel when collapsed.

## Direction

Use `DirectionProvider` and the matching HTML `dir` attribute for RTL layouts. Rows, trailing controls, fades and the back chevron follow the direction. Set `side="right"` to place the panel on the right.

## Portal container

On small screens the panel is a sheet that portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` on `SidebarPanel`, and as `hotkeyContainer` on `SidebarTrigger` for its shortcut hint.
