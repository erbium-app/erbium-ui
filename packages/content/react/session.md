---
title: "Session"
description: "Read a session and create actions supported by its current turn."
---

Import the helpers and types from `@erbium-ui/react/session`.

## Anatomy

The host handles replay and delivery. Pass the folded `SessionView` and current `Capabilities` to [Composer](/docs/react/composer) and each `SessionItem` to [Trace](/docs/blocks/trace).

```tsx
const action = sessionControl({ view, capabilities }, control);

if (action) {
  dispatch(action);
}
```

## API

- `sessionMessage(options, prompt)` creates a Message for a finished session.
- `sessionControl(options, control)` targets the current turn. It checks capabilities and open questions.
- Both return a `ComposerAction` or null when unavailable. Keep the draft if no action is available.
- `traceText(row)` returns a display label without exposing opaque content.
