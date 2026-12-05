---
title: "Tag suggestions"
description: "Suggest existing tags and still create new ones."
---

Give the combobox `items` and popup parts to suggest existing labels. With `autoHighlight`, Enter picks the first match; when nothing matches, Enter adds the typed text as a new label, and `ComboboxEmpty` says so.

Leave chosen tags out of `items`. A multiple combobox deselects a chosen item that is picked again, so a typed duplicate that matched its own suggestion would remove the tag. Without it in the list, the duplicate is refused and the field shakes.
