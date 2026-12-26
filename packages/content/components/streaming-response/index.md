---
title: "Streaming Response"
description: "A model's reply as it streams in: Markdown, highlighted code, waiting, retry and error states, and your own UI."
---

## Usage

Import from `@erbium/ui/blocks/streaming-response`. Your OpenCode client reads the session's events with the shared reducer, and `StreamingResponse` shows the reply's text, status and error:

```tsx
import {
  assistantText,
  isResponseBusy,
  reduceSessionEvents,
} from "@erbium-ui/react/streaming-response";

const session = reduceSessionEvents(events);
const reply = session.messages.findLast(
  (message) => message.type === "assistant"
);
const text = reply?.type === "assistant" ? assistantText(reply) : "";

return (
  <StreamingResponse
    text={text}
    status={session.status}
    connection={session.connection}
    error={reply?.type === "assistant" ? reply.error : undefined}
  />
);
```

The Markdown is rendered by [Pierre's Words](https://diffs.com) (`@pierre/words`), which parses only the unfinished end of the response on each update, closes syntax that is still open, and highlights code while it arrives. Words is in beta; its API may still change. Code uses the same Vitesse light and dark colors as [Code Block](/docs/blocks/code-block).

## Design system

Blocks in a response look and behave like Erbium's components, in the same themes:

| Markdown | Looks like |
| --- | --- |
| Fenced code | [Code Block](/docs/blocks/code-block), with its copy button |
| `title="…"` after the language | The code block's header, with the language icon |
| Tables | [Table](/docs/components/table), scrolling sideways when wide |
| Task lists | A read-only [Checkbox](/docs/components/checkbox) |
| `> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION` | An [Alert](/docs/components/alert) |
| `---` | [Separator](/docs/components/separator) |
| `<kbd>`, with `allowedHtml={{ kbd: [] }}` | [Kbd](/docs/components/kbd) |
| An island that is not ready | A [Marker](/docs/components/marker) |

Headings, lists, quotes, links and inline code follow [Typography](/docs/foundations/typography). Icons come from the same [set](/docs/foundations/icons) as `Icon`, your own included. Images do not open in a lightbox.

Text wraps plainly, both while a reply streams and after it ends, so no line moves when it finishes. Pretty or balanced wrapping would re-flow lines at that point.

## Status

`StreamingResponse` does not read streams. Any source of text works: pass all of the text received so far as `text`, with OpenCode's session `status`, optional `connection`, and `error` from the assistant message's `SessionError.Error`. `status` defaults to `{ type: "idle" }` and `connection` to `"connected"`, so a saved message needs only `text`.

| `status` | Meaning | Shows |
| --- | --- | --- |
| `{ type: "idle" }` | Nothing is running. The text is final, or was stopped. | Markdown and actions |
| `{ type: "busy" }` | The reply is arriving. | Markdown with a caret, or the waiting state until there is text |
| `{ type: "retry", attempt, message, next }` | The session waits to retry a failed step. | The waiting state with the attempt, or Markdown when text already arrived |

`connection: "reconnecting"` shows `Reconnecting…` while waiting. `error` is independent of status: pass OpenCode's structured error (or your own node) and `StreamingResponseError` shows it, keeping any text that arrived. The checks and types come from the [unstyled streaming response](/docs/react/streaming-response).

## Composition

Without children, `StreamingResponse` renders the waiting state, the content and the error. Pass parts to change one or to add actions.

```tsx
<StreamingResponse text={text} status={status} error={reply.error}>
  <StreamingResponsePending>Searching the files…</StreamingResponsePending>
  <StreamingResponseContent />
  <StreamingResponseError />
  <StreamingResponseActions>
    <CopyButton value={text} aria-label="Copy response" />
  </StreamingResponseActions>
</StreamingResponse>
```

| Part | Renders |
| --- | --- |
| `StreamingResponse` | The response, with `data-status` and `data-connection`. |
| `StreamingResponsePending` | A marker while there is nothing to read yet. It says `Retrying (attempt n)…` for a retry, `Reconnecting…` while reconnecting, and `Thinking…` otherwise. `indicator` replaces its [Matrix](/docs/blocks/matrix). |
| `StreamingResponseContent` | The Markdown. Takes the props of Words' `Markdown` component. |
| `StreamingResponseError` | An alert with `error` or your children, whenever an error is given. |
| `StreamingResponseActions` | Your controls. They hold their place and appear once the session is idle or settled. |

`useStreamingResponse()` returns `text`, `status`, `connection` and `error` for your own parts.

## Your own UI in a response

A fenced code block named `island-<name>` mounts the component you register under that name. The fence holds JSON with a string `id`.

```tsx
const islands: StreamingResponseIslands = {
  deployment: {
    pending: "Preparing the deployment…",
    render: ({ id, service }) =>
      typeof service === "string" ? (
        <Deployment key={id} service={service} />
      ) : null,
  },
};

<StreamingResponseContent islands={islands} />;
```

The component mounts when the fence closes; `pending` shows until then. The data is model output, so validate it, return `null` to show the source as code, and ask the reader to confirm anything that changes data. Define `islands` outside render: a new object formats the whole response again. Tell your model which islands exist and what JSON each one takes.

## Content options

`StreamingResponseContent` passes its props to Words' `Markdown`:

- `animated` fades new text in. It is on by default, and Words skips it when the reader prefers reduced motion.
- `caret` is `"block"` (default), `"circle"` or `false`.
- `math` renders `$…$` and `$$…$$` as SVG. It is off by default, so prices stay text.
- `cjk` allows emphasis next to Chinese, Japanese and Korean text.
- `components` edits the HTML of an element by tag. These hooks take and return HTML strings and are trusted code, so escape anything you add. The block uses hooks for `a`, `blockquote`, `div`, `hr`, `input`, `kbd` and `table`; yours replace them for that tag.
- `plugins` adds renderers for code blocks, such as Words' Mermaid plugin.
- `lineNumbers` numbers the lines of code blocks. It is off by default.

The renderer loads with the first response, and the text shows as plain source until then. Call `preloadStreamingResponse()` when a chat opens to load it earlier.

## Testing and demos

The examples script OpenCode v2 events and fold them with the same reducer a live client uses, so `status`, `text` and reasoning behave as they do against an OpenCode server. A scripted reply is a list of events such as `session.text.started`, `session.text.delta`, `session.text.ended`, `session.step.ended` and `session.status`:

```tsx
const state = reduceSessionEvents(events);

<StreamingResponse
  text={assistantText(state.messages.findLast(isAssistant))}
  status={state.status}
  connection={state.connection}
  error={reply?.error}
/>;
```

The showcase's `src/opencode-script.ts` builds these scripts and plays them through `applySessionEvent` one at a time, so live playback and replaying the whole list match.

## Safety

Model output is untrusted.

- Raw HTML is dropped. `allowedHtml` keeps the tags and attributes you list.
- Unsafe URLs, such as `javascript:` and `data:`, are removed.
- Remote images are not loaded, because a prompt-injected model can send data away in an image URL. To allow hosts you trust, pass `urlTransform`. It replaces the image rule, and unsafe URLs are still removed.
- `urlTransform` does not see URLs in raw HTML, so do not allow tags or attributes that load a URL, such as `img`, `src` or `srcset`.
- Links to other sites open in a new tab, as they do in [Link](/docs/components/link).

```tsx
<StreamingResponseContent
  urlTransform={(url, key) =>
    key === "href" || url.startsWith("https://images.example.com/") ? url : null
  }
/>
```

## Scrolling

Put responses in [Message Scroller](/docs/components/message-scroller) with `autoScroll` to follow a reply while the reader is at the end. Code blocks in a response have no height limit, so the transcript is the only thing that scrolls vertically.

## Accessibility

The content is `aria-busy` while text can arrive, and the waiting state is announced. A response is not a live region by itself, so text is not read out token by token. Put the transcript in a log, such as `MessageScrollerContent`, and set `aria-busy` on it while a reply streams. Wide tables scroll inside a focusable region.
