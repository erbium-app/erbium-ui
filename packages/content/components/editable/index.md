---
title: "Editable"
description: "Edit text directly in place."
---

This page covers Erbium’s styled Editable. Build your own design with [unstyled Editable from `@erbium-ui/react`](/docs/react/editable) to reuse its draft state, keyboard behavior, and focus management.

## Usage

A single-line inline editor. The preview stays in the layout while the input overlays it, keeping the text position and neighboring content stable during editing. Enter or blur saves; Escape cancels.

## Names

`EditableLabel` is the name of something people own, such as a report, a project or a chat. It takes the text style of the title around it, so it goes inside a `CardTitle`, an `ItemTitle`, a `BreadcrumbPage` or a heading.

```tsx
<CardTitle>
  <EditableLabel label="Report name" value={name} onRename={rename} />
</CardTitle>
```

`onRename` receives a trimmed name, never an empty or unchanged one. Update `value` at once, so the old name does not show in between. Leave `onRename` out for people who may not rename, and the label is plain text.

To rename from a menu, wrap the label and the menu in an `EditableLabelGroup` and put a `MenuRenameItem` in the menu. The menu leaves focus to the field. One group holds one label.

```tsx
<EditableLabelGroup>
  <EditableLabel value={name} onRename={rename} />
  <Menu>
    <MenuTrigger>Actions</MenuTrigger>
    <MenuContent>
      <MenuList>
        <MenuRenameItem />
      </MenuList>
    </MenuContent>
  </Menu>
</EditableLabelGroup>
```

Some surfaces have it built in:

| Surface | How to rename |
| --- | --- |
| [Sidebar](/docs/components/sidebar) row | `SidebarItemRename` beside the row's link, and `MenuRenameItem` in its menu |
| [Workspace](/docs/components/workspace) tab | `WorkspaceTabTitle`, and `WorkspaceTabRenameItem` in its menu |
| [Breadcrumb](/docs/components/breadcrumb) | `onRename` |
| [App shell](/docs/blocks/app-shell) title and breadcrumbs | `onRename` |

A link or a button can't hold a field. Where the whole row is one, put the label beside it, as the sidebar does.

| Prop | Description |
| --- | --- |
| `value` | The name now. |
| `onRename` | Receives the new name. Without it the label is plain text. |
| `label` | Names the field, such as "Report name". Defaults to "Name". |
| `triggerMode` | What on the text starts editing: `click` or `doubleClick`. |
| `finalFocus` | Where focus goes after Enter or Escape. By default the label. |
| `maxLength` | Limits the name. |
