# Message scroller: our own primitive

Replace `@shadcn/react/message-scroller` with `@erbium-ui/react/message-scroller`, built from the patterns and edge cases that 160+ agent and chat codebases on disk ran into. This is the detailed spec for step 1 of [20](./20-chat-experience.md#1-scroller), whose measured defects it builds on. Status: built. The primitive, the styled wrapper and every consumer are on it; browser verification and Trace polish remain (see [Decisions](#decisions)).

## How the survey was done

A script scanned every repo under `~/Codes/agents`, `~/Codes/Chat` and `~/Codes/Fullstack/elavie` (sources only, no `node_modules`, `dist` or builds) for seven kinds of signal: follow state (`isAtBottom`, `autoScroll`, `stickToBottom`…), bottom geometry, anchoring, reversed columns, scroll libraries, user-intent input (wheel, touch, selection) and observers. 1,569 files in 169 repos matched, and 144 of them are custom follow implementations. A second pass pulled every code comment in those 144 files that names an edge case (momentum, Safari, selection, collapse, restore…): 3,195 lines, grouped by topic. The scripts and outputs were kept in a session scratchpad, not in the repo.

Libraries in use: `use-stick-to-bottom` in 23 package manifests (ai-elements, prompt-kit and most Vercel-style templates), `@tanstack/react-virtual` in 23, `react-virtuoso` in 4, `@virtuoso.dev/message-list` in 2. None of them anchors a new prompt near the top (ChatGPT style). The best handling lives in hand-written controllers, which this brief draws on.

## The strongest references

| Repo | File | Why |
| --- | --- | --- |
| chat-ui (Hugging Face) | `src/lib/utils/scroll/stickToBottom.ts`, `chatScroll.svelte.ts` | Geometry-led follow, gesture attribution, Safari clamps, own spring, reservation by position |
| opencode | `packages/app/src/session/timeline/machine.ts` | Pure transition function; gestures, momentum, zoom slack, an anchored tool call |
| onyx | `web/src/lib/chatScroll/components/ChatScrollContainer.tsx` | following / reading / gliding modes, `min-height` reservation in `cqh`, opened rows, restore |
| pi-mono | `apps/p2/src/web/use-chat-scroll.ts` | Why not a reversed column, native vs manual scroll anchoring, WebKit momentum |
| penguin-harness | `packages/web/src/features/chat/stream-follow.ts` | Exit and resume as separate judgements, holds, first-event initialisation |
| CopilotKit | `v2/hooks/use-pin-to-send.ts`, `CopilotChatView.tsx` | `autoScroll: "pin-to-bottom" \| "pin-to-send" \| "none"`, spacer bookkeeping, StrictMode |
| hermes-agent | `apps/desktop/src/components/assistant-ui/thread/list.tsx` | Prepend anchors, settle loops, session switches |
| use-stick-to-bottom | `src/useStickToBottom.ts` | Direction-aware escape, selection escape, 70px re-lock |

## Edge cases, with what handled them

### Who moved the view

1. **Only upward movement leaves following.** A wheel with `deltaY < 0`, a finger dragging down, ArrowUp, PageUp, Home, Shift+Space, or a scrollbar dragged up. A downward or sideways gesture at the end changes nothing. (use-stick-to-bottom `handleWheel`; penguin `stream-follow.ts:6`; opencode `scroll.intent` "only an upward one over overflowing content stops following"; shadcn #11224, #12766.)
2. **Leaving can't depend on a distance threshold.** A short transcript with less slack than the threshold could never be left, and each chunk would fight the reader. Leave on the gesture itself, even when nothing moved. (penguin `stream-follow.ts:6-11`.)
3. **Rejoin by moving down into a zone near the end.** 70px (use-stick-to-bottom), 80px (penguin, TanStack Virtual's chat example), 100px (Pi-App, Vercel chatbot), 150px (MUI). A reader who escaped is not re-pinned merely for still sitting inside the zone; they must move down into it. (Pi-App `stickToBottom.ts:1-9`.)
4. **Content shrinking to the end rejoins.** A collapse that clamps the view to the end leaves nothing below to read. (use-stick-to-bottom `contentRef` resize; chat-ui header.)
5. **A gesture-less upward scroll is the browser, not the reader.** Safari clamps the position while DOM nodes swap (streaming Markdown, keyed re-renders, hydration) and reports it as a scroll. chat-ui stamps gestures and undoes an unattributed upward move instead of obeying it. A gesture window keeps a fling's momentum attributed to the reader. (chat-ui `stickToBottom.ts:60-90`.)
6. **Find-in-page and assistive technology move the view with a quiet DOM.** chat-ui treats a gesture-less move with no recent mutation as the reader's. (Same file, mutation window.)
7. **Keys typed in a field inside the viewport don't scroll it.** (onyx `:674`; shadcn #12549.)
8. **Focus moves are input.** The browser scrolls a focused element into view. (onyx `:660`.)
9. **A wheel consumed by a nested scroller (a code block) or a sideways pan moves nothing** and must not release. (shadcn #11224; hermes `use-transcript-edge-paging.ts:18`.)
10. **Edge-swipe touches belong to the host** (a nav drawer) and cancel nothing. (chat-ui option.)
11. **Selecting text stops movement.** use-stick-to-bottom escapes while the mouse is down with a selection inside the scroller. penguin's selection menu _holds_ the view: snaps wait, intent is unchanged, and releasing the hold catches up. (penguin header "Hold".)
12. **Opening a row keeps its top edge** until the reader scrolls. opencode's `anchored` state is "a revealed tool call, whose top edge stays put". onyx scrolls an opened row just enough to show its bottom above the composer; a view following a streaming reply keeps to the end instead. (Our finding 4; shadcn #12930.)

### Writing the scroll position

13. **Never smooth-scroll to follow a stream.** Overlapping smooth scrolls jitter, and a native smooth scroll can't be interrupted, so a wheel-up mid-glide is lost. Follow with instant writes; animate only explicit moves (send, the end button) with an own spring that re-reads its target each frame and that any upward gesture cancels. (coco-server, json-render, Pi-App, lmnr; penguin `message-stream.tsx:320`; chat-ui spring.)
14. **Override CSS `scroll-behavior: smooth`** for instant writes. (Pi-App `:100`; lmnr `:38`.)
15. **Follow writes go through the next frame**, so a same-frame user scroll is classified first and cancels the write. (chat-ui `Animation` comment.)
16. **Skip writes that change nothing.** Every write stops WebKit's fling momentum, and a stream resizes many times a second. iOS also defers writes until momentum ends. (pi-mono `:92`; opencode `:182`.)
17. **Rubber-banding** reports `scrollTop` outside `[0, max]`; clamp it before comparing directions. (chat-ui `:215`; pi-mono `:53`.)
18. **Page zoom and fractions.** Chrome can stop up to 4px short of `scrollHeight - clientHeight` under zoom; Firefox scrolls in fractions. Use a slack for "reached the end", not equality. (opencode `ZOOM_SLACK`; onyx `:281`.)
19. **Native scroll anchoring** (`overflow-anchor`) fights the writes while following, and keeps the reader's place while reading (Chrome and Firefox, even mid-fling). Turn it off while following, on while reading; Safari has none, so keep the first visible row in place by hand. (chat-ui `:278`; pi-mono header; onyx "reading".)
20. **Hidden tabs** throttle `requestAnimationFrame`; a glide would replay on return. Jump instead, and leave a hidden transcript alone until it shows. (chat-ui `:229`; pi-mono `:217`.)
21. **Reduced motion** turns glides into jumps.

### Turn anchoring (the prompt near the top)

22. **Reserve room below the new prompt** so it can sit near the top while a short reply streams. Two ways: a spacer element (shadcn, CopilotKit `pin-to-send`) or a `min-height` on the latest turn (chat-ui, onyx in container-query `cqh`). The reserved, unfilled room is layout, not content: it must not count as "below the view". (onyx `:303`; CopilotKit `CopilotChatView.tsx:884`.)
23. **Bind the reservation to the turn's position, not its key.** After a stream, servers reconcile and re-key messages; a key-bound reservation blinks out for a render, the browser clamps, and the view jumps. (chat-ui `chatScroll.svelte.ts:97`.) Our transcript keys the reply by its prompt id, which avoids this as long as the prompt keeps its id.
24. **Anchor only a fresh reply** (send, edit, regenerate). A reply that resumes (an answered `ask_user`, a parked wait ending, an approval) is not a new turn: anchoring it would yank a following reader to the turn's top. (chat-ui `:57`.) This matters for TanStack AI interrupts.
25. **A turn taller than the view glides to its prompt, not the end**, so the prompt isn't passed. (onyx `:46`.)
26. **After the reply fills the view: follow, or stay?** shadcn hands over to following; chat-ui leaves the reader at the anchor ("the beginning of a fast model's answer never runs away from them") and follows only when the reader scrolls into the end zone. Both are reasonable; it should be a choice.
27. **A spacer resized inside a ResizeObserver feeds back** into the observer ("ResizeObserver loop completed"). Read geometry before resizing the spacer, resize it before writing the position, and batch per frame. (CopilotKit `:1251`, `:1529`; shadcn #11084.)
28. **StrictMode tears effects down before the pin runs**; the next run must pin again or the spacer stays full height forever. (CopilotKit `use-pin-to-send.ts:88`; shadcn #12832.)
29. **A queued message dropped unsent** leaves nothing pinned; release the reserved room. (CopilotKit `:69`.)
30. **Anchors already present at mount must be registered**, or a later same-count swap re-anchors a stale turn. (shadcn #11128, #11181.)

### Content that changes size

31. **Late growth**: images decoding, fonts swapping, code highlighting, Markdown completing, island components mounting. Following: snap to the end. Reading: keep the visible row in place.
32. **Pierre Words keeps animating after the stream ends** (fades, and `onAnimationEnd` marks the real end). Keep following through that drain, or the last lines land below the fold. (onyx pauses following "for the typewriter's post-finish drain".)
33. **Small height noise** (sub-pixel reflow, a thinking line growing) shouldn't trigger a follow write; ignore deltas under about 4px. (Pi-App `STICK_HEIGHT_NOISE_PX`; vibe-kanban 5px.)
34. **The first scroll event has no direction.** Initialise from position, and have programmatic snaps report where they landed synchronously, so an image decoding between the snap and its event doesn't read as the reader leaving. (penguin header.)
35. **The composer overlays the bottom.** Keep clearance for it, exclude it from "at the end", and when it grows (a second line, a queued chip) while following, stay at the end. (onyx footer; pi-mono `:381`; opencode "a growing composer at the end".)
36. **No `content-visibility: auto` on rows**: a skipped row reports its placeholder size when it mounts, so anchoring measures the wrong place. (Our wrapper; shadcn #11175, #11643.)

### History, navigation and restoring

37. **Prepending history keeps the place.** Capture the anchor before the commit and restore it in the same commit; only a taller tree counts as the prepend; don't anchor while a load is still settling; an unspent anchor must not pin a later append. (hermes `list.tsx:1002-1153`.)
38. **Switching chats drops everything from the outgoing one**: anchors, glides, pending restores. Key the controller by chat. (hermes `:1374`; helmor `:316`; onyx `sessionId`.)
39. **A restore owns the position until it lands**: anchoring and following wait. (t3code `MessagesTimeline.tsx:1783`.) It has to wait for content tall enough to reach the target (elavie retries; hermes settle loop), and ends as soon as the reader acts (our `holdScrollTop`).
40. **Save a position only after the chat was placed**: before that it isn't the reader's. (onyx `:268`.)
41. **A restored position at the end should follow**; anywhere else, read.
42. **Which history entry owns a position.** Router keys by history entry by default. elavie keys threads by path, so a chat opened from the sidebar again returns to where it was (`getThreadAwareScrollKey`). Worth offering.
43. **Router regression**: elavie replaced Router's element restoration because `@tanstack/router-core@1.171.4`'s `scrollToTopSelectors` reset overwrote element restores (`apps/plan/web/src/utils/scroll-restoration.ts:4-28`). We are on 1.172.0; check it before relying on Router's own restore.
44. **Server rendering**: the server can't know the place; render as the server did and apply the position after hydration (our wrapper already does).

## What went wrong in elavie

- **Two components for one job**: a native "stick to bottom" `Conversation` and a virtualized one with a different API, then a third, `TranscriptViewport`, for user-led anchoring.
- **The scroll button runs its own** ResizeObserver and MutationObserver to work out "at the end", duplicating the scroller and disagreeing with it (1px vs an 80px threshold).
- **Timers stand in for events**: a 1,500ms restore window, and 120/400/1,200ms "layout is stable" guesses.
- **Any pointerdown, keydown, touchstart or wheel means "reading" for good**; only the button follows again.
- **Following uses a smooth scroll on every resize**, which fights itself during a stream (case 13).
- **Escape hatches**: `onScrollRefReady` for Router, composer clearance by hand (`calc(var(--xenonite-input-height) + 3rem)`), and 292-line restorers copied into two apps.

## Proposed API (to agree before building)

One primitive, Router-agnostic, with a small Router binding. Names follow shadcn where the behaviour is the same.

```tsx
<MessageScroller.Root
  autoScroll // follow the end while the reader is there
  autoScrollThreshold={80} // the rejoin zone (cases 3, 4)
  anchoredReply="follow" // "follow" | "stay": after the reply fills the view (case 26)
  defaultScrollPosition="last-anchor" // "start" | "end" | "last-anchor"
  scrollPreviousItemPeek={64}
  restoreScrollTop={savedTop} // held until content reaches it or the reader acts (39-41)
  onFollowingChange={setFollowing}
>
  <MessageScroller.Viewport>
    {" "}
    {/* clamps, gestures, keys, focus, overflow-anchor */}
    <MessageScroller.Content>
      <MessageScroller.Item messageId={prompt.id} scrollAnchor />
      <MessageScroller.Item messageId={`${prompt.id}-reply`} />{" "}
      {/* holds the reservation */}
    </MessageScroller.Content>
  </MessageScroller.Viewport>
  <MessageScroller.Button direction="end" />
</MessageScroller.Root>
```

- `useMessageScroller()`: `scrollToEnd`, `scrollToStart`, `scrollToMessage`, plus `hold(element)` for rows that open, menus anchored to the content, and selections (cases 11, 12). Collapsibles in `packages/ui` (Trace) call it, so apps get it for free.
- `useMessageScrollerScrollable()`: `start`, `end`, `following`, `anchored`, with hysteresis.
- `useMessageScrollerVisibility()`: `currentAnchorId`, `visibleMessageIds`.
- State attributes: `data-following`, `data-anchored`, `data-autoscrolling`, `data-pending-scroll`.
- Router: `useMessageScrollerRestoration(id, { key?: "entry" | "path" })` returns props for `Root` and `Viewport` (`restoreScrollTop`, `data-scroll-restoration-id`).
- Inside: a pure transition function in `core.ts` (opencode's shape), so the rules are unit-tested without a DOM; DOM wiring in `parts.tsx`; hooks in `client.ts`.

Out of scope for the first version: virtualization (rows stay rendered, as the docs promise), and scroll-linked glides of new rows (pi-mono `#glide`).

## Decisions

1. Router binding lives only in `packages/ui`. The primitive takes `restoreScrollTop`, so any router plugs in.
2. An anchored turn hands over to following once its reply fills the view. There is no `anchoredReply` prop.
3. Reservation is a spacer element after the content, sized imperatively.
4. The rejoin zone (`scrollEndThreshold`) is 80px.
5. `Provider` is folded into `Root`. Controls that use the hooks sit inside it.
6. Questionnaire stays on `@shadcn/react`.

Built differently from the proposal: the rules live in a DOM controller (`controller.ts`) with pure geometry in `core.ts`, not a pure transition function. Disclosures need no wiring, because a click on any `[aria-expanded]` or `<summary>` keeps its trigger in place, so Trace doesn't call `keep`. A clamp that lands at the end counts as layout, because browsers send it before the resize notification.

Still to check in a browser: momentum on macOS and iOS, find in page, Router restore after a reload, and Pierre Words' animation drain.
