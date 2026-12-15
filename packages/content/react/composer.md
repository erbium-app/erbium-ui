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

## Plugins

Use `composeComposerPlugins` to combine independent contributions. Pass the resulting `preset` to the root and `sources` to one editor suggestion menu inside it. Give plugins unique IDs. One provider may own inline completion. Each plugin can add Tiptap `extensions`, `commands` for slash queries and `mentions` for context. A provider can supply local `items` or an asynchronous `load` function.

```tsx
const { preset, sources } = composeComposerPlugins([
  {
    id: "project",
    label: "Files",
    mentions: {
      load: ({ query, scopeKey, signal }) =>
        searchFiles(scopeKey, query, signal),
    },
  },
  {
    id: "templates",
    label: "Templates",
    commands: {
      items: [{ id: "plan", label: "Plan", text: "Make a plan for " }],
    },
  },
]);
```

Search results keep registration order. Each provider has its own item ID namespace. When one provider fails, matches from the others stay available. Authorize referenced resources again in the host before delivery.
