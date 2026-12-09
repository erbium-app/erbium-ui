---
title: "Toolbar"
description: "Related actions with keyboard navigation."
---

## Usage

Set `size` on `Toolbar` to size its buttons and links. A `ToolbarGroup` can override that size for its section, and an individual action can override either. The default action size is `default`; icon-only toolbars use `icon`.

A labeled command bar with arrow-key navigation. `ToolbarButton` and `ToolbarLink` use the shared button styles; compose toggles or popup triggers with the button’s `render` prop. In a horizontal toolbar, put an input last so arrow keys still work for text editing.

**Import:** `@erbium/ui/components/toolbar`
