---
title: "Composer"
description: "Submit a scoped Tiptap draft and preserve changes made while the host accepts it."
---

Use the [styled Composer](/docs/blocks/composer) for a prompt with an input group, toolbar and send button.

**Import:** `@erbium-ui/react/composer`

## Anatomy

```tsx
import { Composer } from "@erbium-ui/react/composer";

<Composer.Root
  label="Prompt"
  scopeKey={threadId}
  onSubmit={async ({ snapshot, operationId, signal }) => {
    await enqueue(snapshot.document, { operationId, signal });
    return { kind: "accepted", operationId };
  }}
>
  <Composer.Input />
</Composer.Root>;
```

## API

Supply a unique `scopeKey` per active draft. Changing it destroys the old editor and aborts its pending request. Save drafts in the host with `onDocumentChange` and restore with `defaultValue` on mount. Keep `data` immutable and stable across renders. `intent` defaults to `"send"`. The snapshot captures the document, scope, revision and data before calling the host.

Use `preset` for editor extensions, clipboard handling, completion and `submitOn` (`"enter"` or `"mod-enter"`). Configure extensions at mount. Set `readOnly` to prevent edits, or `blocked` to prevent submission while allowing edits. Enable `allowAttachmentsOnly` when the host accepts files without text.

- `useComposerCanSubmit()` checks content, editability and delivery state.
- `useComposerActions()` exposes `focus`, `submit` and `reconcile`.
- `useComposerScopeKey()` identifies the draft for scoped searches.
- `useComposerSubmission()` reports idle, submitting, rejected or uncertain.
- `createComposerDelivery()` provides the receipt lifecycle outside React. `canSubmit(state)` checks the delivery lock alone.

Return `accepted` once the host owns the prompt. A matching acceptance clears only an unchanged draft and calls `onClear`. Return `rejected` with a reason when retrying is safe. A thrown error, mismatched ID or explicit `uncertain` receipt locks resubmission. Look up the original operation in the host and pass its confirmed receipt to `reconcile`.
