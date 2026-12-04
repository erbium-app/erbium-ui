---
title: "Row menus"
description: "Trailing actions, the ⋯ menu and the context menu of a row."
story: RowMenus
---

Each row composes its own trailing parts. Where the pointer hovers, they float over the end of the label and show while the row is hovered, holds keyboard focus or has a menu open; on touch screens they stay in the row.

- **Quarterly report** has a `SidebarItemAction` that stars it, and a `SidebarItemMenu` whose actions open from ⋯ and from a right-click or long-press.
- **Design review** has a searchable menu: type to filter its actions.
- **Release notes** shows different actions on right-click, from `SidebarItemContextMenu`, than behind ⋯. Its long label fades where it is cut off and shows in full in a tooltip.
- **Archive** has only a context menu, so the row shows no ⋯.
