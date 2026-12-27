// @vitest-environment jsdom
import { useComposerSession } from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import type { SessionView } from "@erbium-ui/react/session";
import { initialView } from "@erbium/showcase/scripted-session";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { scriptedRun } from "@/chat/agent";
import { target, resolveFile } from "@/chat/tools";

import { Composer } from "./composer";
import { Transcript, TranscriptTurns } from "./transcript";

type SessionStatus = "working" | "finished";

const busy = "working";
const idle = "finished";
const host = { resolveFile, openSession: vi.fn<(id: string) => void>() };

const script = (base: SessionView, id: string, text: string, answer: string) =>
  scriptedRun(
    base,
    {
      id,
      version: 1,
      sessionId: "thread",
      action: base.turn
        ? { _tag: "Message", prompt: { text } }
        : { target, _tag: "Start", prompt: { text } },
    },
    answer
  );

const reply = (state: "running" | "completed") =>
  script(initialView, "prompt", "List", "Done").find(({ view }) =>
    view.items.some((row) => row.kind === "Tool" && row.status === state)
  )?.view ?? initialView;

const turns = (state: "running" | "completed") => (
  <MessageScroller>
    <MessageScrollerViewport>
      <MessageScrollerContent>
        <TranscriptTurns {...host} view={reply(state)} />
      </MessageScrollerContent>
    </MessageScrollerViewport>
  </MessageScroller>
);

const Chat = ({ status }: { status: SessionStatus }) => {
  const session = useComposerSession<ComposerMessage<unknown>>({
    chat: { state: status },
    send: () => {},
  });

  return (
    <Composer session={session}>
      <Transcript {...host} view={{ ...reply("completed"), state: status }} />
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
    expect(screen.queryByText("Working")).toBeNull();

    rerender(turns("completed"));

    expect(motions()).toStrictEqual(["wave"]);
    expect(screen.getByText("Working")).toBeDefined();
  });
});

const conversation = (state: SessionStatus): SessionView => {
  const first =
    script(initialView, "first", "First question", "First answer.").at(-1)
      ?.view ?? initialView;

  const second =
    script(first, "second", "Second question", "Second answer.").at(-1)?.view ??
    initialView;

  if (state === "finished") {
    return second;
  }

  const { end: _end, ...live } = second;

  return {
    ...live,
    state,
    items: second.items.map((row) =>
      row.attemptId === second.turn?.attemptId && row.kind === "Text"
        ? {
            attemptId: row.attemptId,
            itemId: row.itemId,
            status: "streaming",
            kind: "Text",
            preview: {
              _tag: "Preview",
              itemId: row.itemId,
              revision: 1,
              text: "Second answer.",
            },
          }
        : row
    ),
  };
};

const actionsFor = (
  status: SessionStatus,
  props: Partial<ComponentProps<typeof TranscriptTurns>> = {}
) => (
  <MessageScroller>
    <MessageScrollerViewport>
      <MessageScrollerContent>
        <TranscriptTurns {...host} view={conversation(status)} {...props} />
      </MessageScrollerContent>
    </MessageScrollerViewport>
  </MessageScroller>
);

const rows = () => [
  ...document.querySelectorAll<HTMLElement>(
    '[role="toolbar"][aria-label="Reply actions"]'
  ),
];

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
    expect(screen.queryByText("Working")).toBeNull();
    expect(rows().at(-1)?.dataset.busy).toBe("true");

    rerender(actionsFor(idle));

    expect(screen.queryByText("Working")).toBeNull();
    expect(rows().at(-1)?.dataset.busy).toBeUndefined();
  });

  it("offers none where the chat is only shown", () => {
    stubResizeObserver();

    render(actionsFor(idle, { actions: false }));

    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });
});

describe("session history", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("deduplicates accepted commands and separates an agent from its author", () => {
    stubResizeObserver();
    const view = conversation(idle);
    const [first] = view.messages;

    if (first === undefined) {
      throw new Error("Missing prompt");
    }

    const agent: typeof first = {
      ...first,
      actor: {
        _tag: "Agent",
        userId: "author",
        sessionId: "origin",
        turnId: "original",
        chain: [],
      },
    };

    render(
      actionsFor(idle, {
        view: { ...view, messages: [agent, agent] },
        identities: new Map([["author", "Ada"]]),
      })
    );

    expect(screen.getAllByText("First question")).toHaveLength(1);
    expect(
      screen.getByText(/Agent from origin .*original.*Author: Ada/u)
    ).toBeDefined();
  });

  it("routes a child question to its session and lists the losses in a handoff", () => {
    stubResizeObserver();
    const view = conversation(idle);
    const openSession = vi.fn<(id: string) => void>();
    const child = { childId: "child", delegationId: "task" };
    render(
      actionsFor(idle, {
        openSession,
        view: {
          ...view,
          children: [
            {
              ...child,
              target,
              _tag: "Delegated",
              parentTurnId: "turn-first",
              notice: {
                ...child,
                _tag: "ChildQuestion",
                turnId: "child-turn",
                question: {
                  _tag: "Input",
                  audience: "parent",
                  choices: [],
                  id: "q",
                  prompt: "Which?",
                },
              },
            },
          ],
          handoffs: [
            {
              _tag: "Handoff",
              source: { sessionId: "source", turnId: "old" },
              method: "rebuild",
              omissions: ["images", "tools"],
            },
          ],
        },
      })
    );

    expect(screen.getByText(/Parent agent input/u)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "child child-turn" }));

    expect(openSession).toHaveBeenCalledWith("child");
    expect(screen.getByText(/Rebuilt history.*images, tools/u)).toBeDefined();
  });

  it("leaves unknown payloads private and resolves a missing file only on demand", async () => {
    stubResizeObserver();
    const view = conversation(idle);
    const resolve = vi.fn<typeof resolveFile>(resolveFile);
    const attemptId = "attempt-first";
    render(
      actionsFor(idle, {
        resolveFile: resolve,
        view: {
          ...view,
          items: [
            {
              attemptId,
              itemId: "x",
              kind: "Diagram",
              status: "unknown",
              preview: {
                _tag: "Preview",
                text: "private",
                itemId: "x",
                revision: 1,
              },
            },
            {
              attemptId,
              itemId: "file",
              kind: "Artifact",
              status: "completed",
              item: {
                _tag: "Artifact",
                id: "file",
                file: { fileId: "missing", bytes: 1, mediaType: "image/png" },
              },
            },
          ],
        },
      })
    );

    expect(screen.queryByText("private")).toBeNull();
    expect(screen.getByText("Unknown item")).toBeDefined();
    expect(resolve).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Load image/png" }));

    await expect(screen.findByText("File unavailable")).resolves.toBeDefined();
  });
});
