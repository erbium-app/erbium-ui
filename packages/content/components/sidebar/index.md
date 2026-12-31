---
title: "Sidebar"
description: "Collapsible, resizable navigation beside the page."
---

## Usage

**Import:** `@erbium/ui/components/sidebar`

```tsx
<SidebarRoot>
  <SidebarPanel collapsible="icon">
    <SidebarNav label="Main">
      <SidebarSection>
        <SidebarSectionLabel>Workspace</SidebarSectionLabel>
        <SidebarList>
          <SidebarItem>
            <SidebarItemLink to="/inbox">
              <Icon name="inbox" />
              <SidebarItemLabel>Inbox</SidebarItemLabel>
            </SidebarItemLink>
            <SidebarItemBadge>4</SidebarItemBadge>
          </SidebarItem>
        </SidebarList>
      </SidebarSection>
    </SidebarNav>
    <SidebarRail />
  </SidebarPanel>
  <SidebarInset>
    <SidebarTrigger />
    {children}
  </SidebarInset>
</SidebarRoot>
```

`SidebarItemLink` takes TanStack Router's link options, or an `href`. Use `SidebarItemButton` for actions. For a complete app layout, use [App Shell](/docs/blocks/app-shell).

## Composition

```text
SidebarRoot
├── SidebarPanel
│   ├── SidebarHeader
│   ├── SidebarNav
│   │   └── SidebarSection
│   │       ├── SidebarSectionLabel | SidebarSectionTrigger
│   │       ├── SidebarSectionAction
│   │       └── SidebarSectionContent
│   │           └── SidebarList
│   │               └── SidebarItem
│   │                   ├── SidebarItemLink | SidebarItemButton
│   │                   │   └── SidebarItemLabel
│   │                   ├── SidebarItemBadge
│   │                   ├── SidebarItemAction
│   │                   ├── SidebarItemRename
│   │                   ├── SidebarItemMenu
│   │                   │   └── MenuRenameItem
│   │                   ├── SidebarItemContextMenu
│   │                   └── SidebarItemPreview
│   ├── SidebarFooter
│   └── SidebarRail
└── SidebarInset
    └── SidebarTrigger
```

## API reference

### SidebarRoot

`Mod+B` toggles the panel. To save its state, store what the callbacks report and pass it back as the defaults.

| Prop                    | Type                      | Default           |
| ----------------------- | ------------------------- | ----------------- |
| `defaultOpen`, `open`   | `boolean`                 | `true`            |
| `onOpenChange`          | `(open: boolean) => void` | —                 |
| `defaultWidth`, `width` | `number`                  | `--sidebar-width` |
| `onWidthChange`         | `(width: number) => void` | —                 |
| `minWidth`, `maxWidth`  | `number`                  | `224`, `352`      |

### SidebarPanel

| Prop | Type | Description |
| --- | --- | --- |
| `side` | `"left" \| "right"` | The physical side, in either text direction. |
| `variant` | `"sidebar" \| "inset"` | `inset` raises the page beside the panel. |
| `collapsible` | `"offcanvas" \| "icon" \| "none"` | How it collapses on desktop. It is a sheet on mobile. |
| `container` | `HTMLElement` | Where the mobile sheet portals. |

### Navigation

| Part | Prop | Description |
| --- | --- | --- |
| `SidebarNav` | `label` | Names the landmark. |
| `SidebarNav` | `scrollRestorationId` | Names its scroll position for Router. |
| `SidebarSection` | `defaultOpen`, `open`, `onOpenChange` | For a section with a `SidebarSectionTrigger`. |
| `SidebarItem` | `keywords` | Other words a search finds the row by. |
| `SidebarItemButton` | `active` | Marks the current row. Links mark themselves. |
| `SidebarItemButton`, `SidebarItemLink` | `size="lg"` | Fits a logo or an avatar beside two lines. |
| `SidebarItemMenu`, `SidebarItemContextMenu` | `searchable` | Filters the actions with a `MenuSearch`. |
| `SidebarItemRename` | `value`, `onRename` | The name, and what to do with a new one. It comes trimmed, and never empty or unchanged. |
| `SidebarItemRename` | `label`, `maxLength` | Names the field, and limits it. |

### useSidebar

Returns `state`, `open`, `setOpen`, `openMobile`, `setOpenMobile`, `isMobile`, `toggleSidebar`, `width`, `setWidth`, `side`, `variant` and `collapsible`.

## Styling

Override the `--sidebar-*` colors to theme it. Hide your own content in a collapsed icon panel with `group-data-[collapsible=icon]/sidebar:opacity-0`, and give a page header `h-(--sidebar-header-height)` to line it up with the panel's.
