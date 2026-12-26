---
title: "Trace"
description: "Rows for the steps an agent takes: reasoning, tool calls, sources, plans and edits."
---

## Usage

`Trace` is a list of lines. Each line has a title, an optional description and status, and a [Matrix](/docs/blocks/matrix) while its work runs. When the work finishes, take the matrix away and the title slides into its place; keep the row mounted so it can. A line can expand to show more detail, link to a page, or open a dialog or sheet. Every line has the same shape, so reasoning, tool calls, sources and plans built from it look and behave the same. Lines added as the work goes on fade in, and the list grows smoothly with them.

Use `Trace` for the steps an agent takes, such as calling a tool, running a subagent or editing a file. For a sequence that is known up front, such as instructions or an order's progress, use [Steps](/docs/components/steps). Use [Streaming Response](/docs/blocks/streaming-response) for its reply, and [Marker](/docs/components/marker) for notes and dividers between turns.

```tsx
<Trace>
  <TraceLine>
    <TraceTitle>Searched for minimumReleaseAge</TraceTitle>
  </TraceLine>
</Trace>
```

Wrap the line in a `TraceCollapsible` to show more detail when it opens:

```tsx
<Trace>
  <TraceCollapsible>
    <TraceCollapsibleTrigger>
      <TraceLine>
        <TraceTitle>Ran node --version</TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
    <TraceCollapsibleContent>v24.18.0</TraceCollapsibleContent>
  </TraceCollapsible>
</Trace>
```

The block takes children, not message parts, so it works with any agent protocol. Map each event or part to a row in your own code.

## Composition

```text
Trace
└── TraceLine
    ├── TraceIcon
    ├── TraceTitle
    ├── TraceDescription
    └── TraceIcon
```

```text
Trace
└── TraceCollapsible
    ├── TraceCollapsibleTrigger
    │   └── TraceLine
    └── TraceCollapsibleContent
```

`TraceLine` is always the line. To make a line do something, wrap it in that thing's trigger: `TraceCollapsibleTrigger`, a link, or the trigger of a [Dialog](/docs/components/dialog), [Sheet](/docs/components/sheet), [Drawer](/docs/components/drawer) or [Popover](/docs/components/popover). `Trace` lays out any trigger or link that wraps a line.

| Part | Renders |
| --- | --- |
| `Trace` | A list of rows. |
| `TraceLine` | One row, a `span`. `status` is an OpenCode tool state status; see Status. |
| `TraceIcon` | A decorative slot. Before the title it holds the matrix while the row works; after it, an indicator such as a chevron. |
| `TraceTitle` | One sentence on one line. It truncates, and shimmers while the row is at work. |
| `TraceDescription` | Secondary text after the title, such as a count or a duration. It does not truncate. |
| `TraceCollapsible` | A row that opens. Takes the props of [Collapsible](/docs/components/collapsible). |
| `TraceCollapsibleTrigger` | The button that opens the row. It adds a chevron after the line. |
| `TraceCollapsibleContent` | The detail, set in behind a carved rail. `keepMounted` keeps nested rows' open state. |

## Status

`status` takes OpenCode's tool state status, so a tool entry's `state.status` passes straight through: `<TraceLine status={tool.state.status}>`. Work without a tool state of its own, such as reasoning, uses `streaming` while it streams and `completed` when it ends.

| Status | Use for | Shows |
| --- | --- | --- |
| `completed`, or none | Work that is done: "Ran pnpm install". | Muted text |
| `streaming` | A tool's input is still arriving, or reasoning is streaming: "Preparing read". Show the partial input in the description or content. | A shimmer on the title |
| `running` | A tool is working: "Running pnpm build". Show progress metadata in the description. | A shimmer on the title |
| `error` | Work that failed. Say so in the title: "Failed to run pnpm lint". | Error color, also on the trigger and chevron |

When the reader interrupts a run, its calls keep the state they had. Pass `completed` for those, so nothing shimmers after the run ends.

## Open state

Rows start closed. `defaultOpen` starts a row open, and `open` with `onOpenChange` controls it. A controlled `open` needs `onOpenChange`, so the reader can still toggle the row.

To open a row while it streams and let the reader's click win, pass `open ?? running`:

```tsx
const [open, setOpen] = useState<boolean>();

<TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
  <TraceCollapsibleTrigger>
    <TraceLine status={running ? "streaming" : "completed"}>…</TraceLine>
  </TraceCollapsibleTrigger>
  <TraceCollapsibleContent>{text}</TraceCollapsibleContent>
</TraceCollapsible>;
```

## Accessibility

`Trace` adds no roles of its own. Each line gets its semantics from the element that wraps it.

- A `TraceLine` on its own is a `span`. It is read as text and is not a tab stop.
- In a `TraceCollapsibleTrigger` it is a button with `aria-expanded`. In a link, or a dialog or sheet trigger, it takes that element's keyboard and focus behavior.
- `TraceIcon` is hidden from assistive tech, so `TraceTitle` is the accessible name. Write a sentence that says what happened, like "Edited trace.tsx", not just "trace.tsx".
- Use [Link](/docs/components/link) for links. It tells screen readers when a link opens a new tab.
- Status is shown with color and motion, so put it in the title too: "Running pnpm build", then "Failed to run pnpm build".
- The shimmer stops when the reader prefers reduced motion. The title still says what is happening.
- `TraceCollapsibleContent` mutes its text. Give a block inside it `text-foreground` if it needs full contrast; `CodeBlock` sets its own color.

## Source

Trace is ported from [shadcn/ui's Trace](https://ui.shadcn.com/docs/components/base/trace) (Base UI variant), with its parts, props and behavior. Erbium draws it with its own parts and tokens:

- The disclosure chevron is `RotatingChevron`: it points down and turns up when open, like Accordion, instead of shadcn's right-to-down turn.
- Trailing chevrons in links and triggers use `RotatingChevron direction="inline-end"`, so they point the other way in right-to-left layouts. External-link arrows flip too.
- Text uses the `caption` role, descriptions the `metadata` role, and spacing the `related` and `tight` gaps. Failed rows use `error`.
- Keyboard focus is Erbium's focus outline, not a ring.
- The content rail is a carved rule, like Separator, drawn on the inline-start side.
- `TraceDescription` takes the muted color of its row in a smaller size, instead of a lighter shade.
- Code Block has no error variant, so failed output in the examples is a plain code block under a failed row.
- The examples map OpenCode assistant content entries to rows: reasoning, tool states with partial input and progress, and errors.
