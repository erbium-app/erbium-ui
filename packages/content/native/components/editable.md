---
title: "Editable"
description: "Text that becomes an input in place."
---

A press on `EditablePreview` shows `EditableInput` with the text selected. The return key and leaving the input save it. Give both the same text classes, so the text keeps its place, and name the input with `aria-label`.

`onValueChange` runs when a save changes the text. Call `details.cancel()` in it to refuse, which keeps editing. For buttons that save and discard, use the [primitive](/docs/native/primitives/editable)'s parts.
