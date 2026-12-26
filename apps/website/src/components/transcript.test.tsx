// @vitest-environment jsdom
import { useComposerSession } from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import type {
  SessionMessageInfo,
  SessionStatus,
} from "@erbium-ui/react/streaming-response";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { Composer } from "./composer";
import { Transcript, TranscriptTurns } from "./transcript";

type Messages = ComponentProps<typeof TranscriptTurns>["messages"];

const busy: SessionStatus = { type: "busy" };
const idle: SessionStatus = { type: "idle" };

const user = (id: string, text: string): SessionMessageInfo => ({
  id,
  text,
  time: { created: 1 },
  type: "user",
});

const assistant = (
  id: string,
  content: Extract<SessionMessageInfo, { type: "assistant" }>["content"]
): SessionMessageInfo => ({
  agent: "workspace",
  model: { id: "workspace", providerID: "erbium" },
  time: { created: 2 },
  type: "assistant",
  content,
  id,
});

// A scripted OpenCode assistant message with one list_files tool call, running or completed.
const reply = (state: "running" | "completed"): Messages => [
  user("prompt", "List"),
  assistant("msg_1", [
    {
      id: "call_1",
      name: "list_files",
      state:
        state === "completed"
          ? {
              content: [{ text: '{"paths":[]}', type: "text" }],
              input: {},
              status: "completed",
            }
          : { input: {}, metadata: {}, status: "running" },
      time: { created: 2, ran: 2 },
      type: "tool",
    },
  ]),
];

const turns = (state: "running" | "completed") => (
  <MessageScroller>
    <MessageScrollerViewport>
      <MessageScrollerContent>
        <TranscriptTurns messages={reply(state)} status={busy} />
      </MessageScrollerContent>
    </MessageScrollerViewport>
  </MessageScroller>
);

const Chat = ({ status }: { status: SessionStatus }) => {
  const session = useComposerSession<ComposerMessage<unknown>>({
    chat: { status },
    send: () => {},
  });

  return (
    <Composer session={session}>
      <Transcript
        threadId="thread"
        messages={reply("completed")}
        status={status}
      />
    </Composer>
  );
};

const stubResizeObserver = () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly disconnect = vi.fn<() => void>();
      readonly observe = vi.fn<() => void>();
      readonly unobserve = vi.fn<() => void>();
    }
  );
};

describe(Transcript, () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("holds announcements while a reply streams", () => {
    stubResizeObserver();

    const { rerender } = render(<Chat status={busy} />);
    const log = screen.getByRole("log");

    expect(log.getAttribute("aria-busy")).toBe("true");

    rerender(<Chat status={idle} />);

    expect(log.hasAttribute("aria-busy")).toBeFalsy();
  });
});

describe(TranscriptTurns, () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows one matrix for the work that is live, between steps too", () => {
    stubResizeObserver();

    const { container, rerender } = render(turns("running"));

    const motions = () =>
      Array.from(
        container.querySelectorAll<HTMLElement>('[data-slot="matrix"]'),
        (matrix) => matrix.dataset.motion
      );

    expect(motions()).toStrictEqual(["radar"]);
    expect(screen.queryByText("Thinking…")).toBeNull();

    rerender(turns("completed"));

    expect(motions()).toStrictEqual(["wave"]);
    expect(screen.getByText("Thinking…")).toBeDefined();
  });
});

const conversation = (): Messages => [
  user("first", "First question"),
  assistant("first-reply", [{ text: "First answer.", type: "text" }]),
  user("second", "Second question"),
  assistant("second-reply", [{ text: "Second answer.", type: "text" }]),
];

const actionsFor = (
  status: SessionStatus,
  props: Partial<ComponentProps<typeof TranscriptTurns>> = {}
) => (
  <MessageScroller>
    <MessageScrollerViewport>
      <MessageScrollerContent>
        <TranscriptTurns messages={conversation()} status={status} {...props} />
      </MessageScrollerContent>
    </MessageScrollerViewport>
  </MessageScroller>
);

const rows = () =>
  screen.getAllByRole("toolbar", { hidden: true, name: "Reply actions" });

describe("message actions in the transcript", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("copies any prompt or reply, and retries only the last reply", () => {
    stubResizeObserver();

    const onRetry = vi.fn<() => void>();

    render(actionsFor(idle, { onRetry }));

    expect(screen.getAllByRole("button", { name: "Copy" })).toHaveLength(4);
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("holds the last reply's actions back until it is done", () => {
    stubResizeObserver();

    const { rerender } = render(
      actionsFor(busy, { onRetry: vi.fn<() => void>() })
    );

    expect(rows().at(0)?.dataset.busy).toBeUndefined();
    expect(rows().at(-1)?.dataset.busy).toBe("true");
    expect(rows().at(-1)?.hasAttribute("inert")).toBeTruthy();

    rerender(actionsFor(idle, { onRetry: vi.fn<() => void>() }));

    expect(rows().at(-1)?.dataset.busy).toBeUndefined();
    expect(rows().at(-1)?.hasAttribute("inert")).toBeFalsy();
  });

  it("adds no waiting row to a reply that has text, while the chat catches up", () => {
    stubResizeObserver();

    const { rerender } = render(actionsFor(busy));

    expect(screen.getByText("Second answer.")).toBeDefined();
    expect(screen.queryByText("Thinking…")).toBeNull();
    expect(rows().at(-1)?.dataset.busy).toBe("true");

    rerender(actionsFor(idle));

    expect(screen.queryByText("Thinking…")).toBeNull();
    expect(rows().at(-1)?.dataset.busy).toBeUndefined();
  });

  it("offers none where the chat is only shown", () => {
    stubResizeObserver();

    render(actionsFor(idle, { actions: false }));

    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });
});
