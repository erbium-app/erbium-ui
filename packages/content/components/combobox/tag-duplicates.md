---
title: "Tag duplicates"
description: "Let tags repeat, and add the typed text when the field loses focus."
---

`allowDuplicates` keeps a tag that is already there, for ordered lists such as pipeline steps. Key repeated chips by their occurrence rather than their index, so removing one keeps the others in place.

`blurBehavior="commit"` adds the unfinished text when focus leaves the field. The default, `keep`, leaves it in the input, and `discard` clears it.
