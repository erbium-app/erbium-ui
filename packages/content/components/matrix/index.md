---
title: "Matrix"
description: "A dot grid whose motion shows what an agent is doing."
---

**Import:** `@erbium/ui/components/matrix`

## Usage

```tsx
import { Matrix } from "@erbium/ui/components/matrix";
```

```tsx
<Matrix status={part.state} />
```

`status` takes the values of a [Trace](/docs/blocks/trace) row, so a TanStack AI tool call's `state` passes straight through. Use `streaming` for thinking and `submitted` while the model has not answered. Streaming text needs no matrix: it has its own caret.

CSS alone animates the dots, on `opacity` and `transform`, so the component renders only when `status` changes. The dots are SVG circles, so they stay round and evenly spaced at any size. A new status starts its motion from the beginning.

Show one matrix for the work that is live now, and give a settled row its own icon back. For activity that has no stages, use a [Spinner](/docs/components/spinner).

## Activity

`status` says where the work stands. `activity` says what kind it is: `read`, `search`, `edit`, `command`, `web`, `subagent`, `plan`, `compact`, `image` or `connect`. Your app picks it from the tool's name.

```tsx
<Matrix activity="edit" status={part.state} />
```

It takes effect while the status is `streaming`, `input-streaming`, `input-complete` or `approval-responded`. Waiting, approval and results look the same for every activity.

## Sync

`sync` says where data stands between the client and the server, and takes the place of `status` and `activity`. Each value comes from something a sync engine reports, shown here for TanStack DB:

| `sync` | When |
| --- | --- |
| `idle` | The collection's status is `idle`. |
| `loading` | The collection's status is `loading`. |
| `ready` | The status is `ready` and no write is waiting. |
| `receiving` | More rows or remote changes are arriving, such as while `isLoadingSubset`. |
| `persisting` | A transaction is `persisting`. |
| `queued` | Writes wait in the offline outbox. |
| `offline` | The client has no connection. |
| `retrying` | `health` has a `failureReason`: something failed and sync is still trying. |
| `reloading` | `health` is `reloading`. |
| `rolled-back` | A transaction `failed` and its optimistic change was undone. |
| `error` | `health` has an `error`, or the status is `error` or `crashed`. |

Several can be true at once, so your app picks one. Put the ones that need the reader first: `error`, `rolled-back`, `offline`, then `retrying`.

```tsx
<Matrix label="Saving" sync="persisting" />
```

## Size and color

It is 16px and takes the text color. `approval-requested` takes the warning color, `complete` the success color and `error` the error color. In sync, `ready` takes the success color, `offline` and `retrying` the warning color, `rolled-back` and `error` the error color, and data on the move the info color. Set the size with a class such as `size-6`.

## Accessibility

The matrix is decorative and hidden from assistive technology, so say the status in text beside it. Where there is no such text, pass `label`. With reduced motion each status shows a still shape.
