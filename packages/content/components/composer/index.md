---
title: "Composer"
description: "A Tiptap prompt with completion, commands, uploads and delivery feedback."
---

Use Composer for a prompt or a short discussion reply. The [headless Composer](/docs/react/composer) owns the editor and tracks whether the host accepted the draft.

**Import:** `@erbium/ui/blocks/composer`

## Usage

```tsx
import { Composer } from "@erbium/ui/blocks/composer";

<Composer.Root
  scopeKey={threadId}
  label="Prompt"
  attachments={{ upload, target: "page" }}
  allowAttachmentsOnly
  onSubmit={send}
>
  <Composer.Frame>
    <Composer.Beam />
    <Composer.Status />
    <Composer.Input placeholder="Ask anything" />
    <Composer.Toolbar />
    <Composer.DropOverlay />
  </Composer.Frame>
  <Composer.FileErrors />
  <Composer.PastedText />
  <Composer.Error />
</Composer.Root>;
```

`onSubmit` receives the captured message, including Markdown, ordered reference parts and upload results. Resolve to accept the draft or reject when the user can safely retry. Use [delivery receipts](/docs/react/composer#messages-and-delivery) for ambiguous outcomes.

`Composer.Beam` sweeps once on mount and stays quiet through sends and replies; pass `entrance={false}` to skip it where mounting is nothing new, such as a saved chat. Pass `active` to orbit while the draft itself is being worked on, such as being translated; a streaming reply shows in the transcript, so leave the composer quiet then. `Composer.Status` tells screen readers what the chat is doing; pass `activity="Searching"` to be more precise.

## Compact replies

Use `<Composer.Input compact />` for a comment or inline reply. It starts at one line, grows as text wraps or the user adds lines, and shrinks when they delete text. At the height limit the input scrolls while the toolbar stays in place. Override the limit with `className`, for example `max-h-32`.

The [selection popover](/docs/editor/editor-selection-popover) uses a separate composer for a comment so Undo in the reply leaves the page unchanged.

## Toolbar

The Model and Agent examples use a wrapping toolbar. Size the triggers against the toolbar’s container so a narrow panel behaves the same on a phone and a desktop. Keep the final actions together in a nonshrinking group with `ms-auto`. This preserves their order in RTL and lets the group move to another line without separating Stop from Send.

`<Composer.Toolbar />` puts a plus button at the leading edge and the session’s stop and submit actions at the trailing edge. The plus menu shows only tools the draft can use.

- **Images and files** opens the picker when the root has `attachments`.
- **Commands** opens the commands supplied by plugins at the caret.
- **Context** opens mentions from plugins, the host’s `context` and files already attached.

A text-only draft with no tools omits the plus button. Shortcut hints appear in the menu. Choosing a command or context returns focus to the draft.

Supply children to replace the default arrangement. Translate the menu with `labels` on `Composer.Tools` and change its file shortcut with `fileShortcut`. Pass `null` to turn the shortcut off. `Composer.Attach` remains available for a direct file picker.

```tsx
<Composer.Toolbar>
  <Composer.Tools labels={{ files: "Images and documents" }} />
  <div className="ms-auto flex items-center gap-related">
    <ContextMeter used={used} limit={limit} />
    <Composer.Stop />
    <Composer.Submit />
  </div>
</Composer.Toolbar>
```

## In a chat

Pass the folded view and the current capabilities to `useSessionComposer`. Forward each action unchanged and use the supplied ID to deduplicate delivery. Pass the result to `Composer.Root` as `session`.

```tsx
const session = useSessionComposer({
  view,
  capabilities,
  queue,
  onAction: (action, id, signal) => submitCommand(action, id, signal),
  onError: reportError,
});
```

`Composer.Submit` is one button for every state of the session:

| The session                       | Empty box      | Something written |
| --------------------------------- | -------------- | ----------------- |
| Is loading                        | Send, disabled | Send, disabled    |
| Is idle                           | Send, disabled | Send              |
| Is idle with a held queue         | Resume queue   | Send              |
| Is working with interrupt enabled | Stop           | Queue             |
| Needs approval or an answer       | Send, disabled | Queue             |

The icons cross over in place, as in [Stateful Icon](/docs/components/stateful-icon). Its tooltip names the action, or says what it waits for, such as an upload. Translate both with `labels` and `reasons`. `Composer.Stop` goes just before it and slides out from under it only while the main button is Queue, so Stop is always within reach. [How the session decides](/docs/react/composer#what-the-button-does) has the full rules.

A composer without a chat, such as for comments, takes `onSubmit` instead, and its button always sends.

## Follow-ups

With a `queue` in the session, the user can write on while a reply runs. Render `Composer.Queue` above the frame. Keep it mounted while the queue is empty, since it also gives the draft its shortcuts.

It lists the prompts in order. Each can move up, go back into the composer to be edited, or be removed. A failed one shows its reason and Retry, and a paused queue shows Resume.

- With steering enabled, Steer delivers a prompt to the active turn. Otherwise follow-ups wait.
- `stash` keeps unsent text while a prompt is edited, and brings it back after the send. Without it, or with a draft in it already, editing needs an empty composer.
- `readUploads` gives back the files of a prompt that is edited. Translate the buttons with `labels`.

## Stash

`Composer.Stash` lets the user set the draft aside with its files, to send something else first. It holds one draft. While there is one, a chip above the frame says so; it and the same shortcut bring the draft back and empty the stash, and its remove button discards the draft. With unsent text in the box, the two change places. Hover the chip to read the prompt: Markdown is rendered, and each file shows in the viewer its chip would use. Translate the chip with `labels`. It also comes back by itself after the next send. See [the stash](/docs/react/composer#stash) for storage.

```tsx
<Composer.Root scopeKey={threadId} label="Prompt" session={session}>
  <Composer.Stash stash={stash} />
  <Composer.Frame>…</Composer.Frame>
</Composer.Root>
```

## Shortcuts

| Keys | Where | What it does |
| --- | --- | --- |
| Mod+U | Draft with uploads | Opens the file picker |
| / | Draft | Opens commands |
| @ | Draft | Opens context |
| Enter | Draft | Sends, or queues while a reply runs |
| Escape | Draft, during a reply | Stops the reply and holds the queue |
| Mod+Enter | Draft, during a reply | Steers the reply with the draft, or interrupts it |
| Mod+Enter | Empty draft, during a reply | Does the same with the first queued prompt |
| Arrow Up | Empty draft | Takes the last queued prompt back to edit it; with none, recalls the prompts sent before |
| Control+S on a Mac, Alt+S elsewhere | Draft | Stashes the draft, or swaps it with the stashed one |
| Control+S on a Mac, Alt+S elsewhere | Empty draft | Restores the stashed draft |
| Alt+Arrow Up, Alt+Arrow Down | Queued prompt | Moves it |
| Delete | Queued prompt | Removes it |

A composer that sends with Mod+Enter steers with Mod+Shift+Enter. Change or turn off a shortcut with `shortcuts={{ now: "Alt+Enter", edit: null }}` on `Composer.Queue` and `shortcut` on `Composer.Stash`. Keys can differ on a Mac: `{ mac: "Control+S", other: "Alt+S" }`. The box keeps the focus after a send, so they work right away. An open menu keeps its keys, and so does an input method.

## Agent work

Place your own controls beside `Composer.Tools` in the toolbar. The **Model** and **Agent** examples compose [Select](/docs/components/select), `Icon` and [Truncate](/docs/components/truncate). Copy the controls you need from the example source. Your application owns the catalog, permissions and selected values.

The **Model** example groups routes by provider. Give each route a stable ID even when two providers use the same display name. Keep the current reasoning level if the new model supports it. Otherwise return to the provider default. Hide the reasoning control when the model offers no levels.

The **Agent** example fixes the computer after the first task. For a session with a fixed target, send the computer, model and optional effort on `Start`. Display the accepted target on subsequent turns. Omit the computer’s `onValueChange` to show a fixed destination and disable the model and reasoning controls. The website uses simulated destinations and models.

For hosts that allow per-prompt settings, pass them as `data` on the root. Validate the captured choices again before dispatch.

```tsx
<Composer.Root
  data={settings}
  scopeKey={threadId}
  label="Task"
  session={session}
>
  <Composer.Queue
    queue={queue}
    detail={({ data }) => data.model}
    onEdit={({ data }) => setSettings(data)}
  />
  …
</Composer.Root>
```

A queued prompt keeps the settings it was written with. `detail` shows them in its row, and `onEdit` gives them back when it is edited. Pass `queue` there to give their messages its type.

Show a [Context Meter](/docs/blocks/context-meter) in the toolbar.

To add a shortcut of your own, call `useComposerShortcut("Alt+M", run)` from `@erbium-ui/react/composer` inside the root.

## Requests

Pass `view.questions` to display an Approval or Input while preserving the draft.

```tsx
<Composer.Frame>
  <Composer.Status />
  <Composer.Requests
    requests={requests}
    renderRequest={(request) => <Request request={request} />}
  >
    <Composer.Input placeholder="Ask anything" />
    <Composer.Toolbar />
  </Composer.Requests>
</Composer.Frame>
```

The frame stays, so give a request no surface or padding of its own. The two cross over while the frame eases to its new height, in step; with reduced motion the change is at once and the request only fades in. The prompt stays mounted while it is hidden, so it takes no focus or keys then. Keep `Composer.Status`, `Composer.Beam` and `Composer.DropOverlay` outside it, directly in the frame.

Use each question’s stable ID for the [reply or decision](/docs/react/composer#questions-and-approvals).

## Suggestions

`Composer.Input` brings its own menu: `@` offers the draft's attachments and the host's `context`, and `/` the plugins' commands. Name the list with `suggestionsLabel`. Pass `plugins` to the root. Plugins can add commands, mention providers, Tiptap extensions and one inline completion provider. Tab accepts the highlighted option or a completion when the menu is closed. Escape dismisses the active suggestion.

## Files

Configure `attachments` once on the root. The [dropzone](/docs/blocks/dropzone) accepts `accept`, `maxSize`, and `maxFiles` per batch. With `target: "page"`, files dropped anywhere on the page reach the active destination. Render `Composer.FileErrors` to announce rejected files.

Every file goes into the text as a chip at the caret. The chip shows its upload: a beam while it uploads, Retry when it fails. Hover a chip to preview it: an image, the text of a file, which scrolls and is rendered when it is Markdown, or a file in its viewer. It shows as soon as the file is attached, without waiting for the upload. Any other file shows its name in a tooltip. Click an image chip to open the shared gallery. Pass [`viewers`](/docs/editor/reference-preview#file-viewers) for other types, and those files show in them on hover and open there too. Remove a file with the button on its chip or with Backspace, and Undo brings it back. Use `resolve` for host references with a scope distinct from the draft. Pass `attached` for references that belong to the draft only while you show them, such as the image open in a [lightbox](/docs/blocks/lightbox#keeping-a-composer-under-the-image): its chip leads the draft, follows paging and leaves when the image closes. Deleting it keeps it out until the image changes. Keep durable resource IDs before accepting a message. The composer clears its uploads on acceptance of an unchanged draft.

To keep long pastes out of the text, set `largePaste: { minLength: 2000 }` in `attachments`. The paste becomes a text file, and `Composer.PastedText` offers to paste it as text instead.

For session images, have the upload return a stored `FileRef` with `fileId`, `bytes` and `mediaType`. Enable the picker only with `capabilities.images`. `composerPrompt(message)` uses Markdown as `text` and includes uploaded `images`. A missing upload blocks delivery.
