// @vitest-environment jsdom
import { useComposerSession } from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { createChat } from "@shadcn/helpers/tanstack-ai";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type { agentTools } from "@/chat/tools";

import { Composer } from "./composer";
import { Transcript, TranscriptTurns } from "./transcript";

type Messages = ComponentProps<typeof TranscriptTurns>["messages"];

// A scripted run, as the agent would stream it: a lookup that has been asked, or one that is done.
const reply = (state: "input-complete" | "complete"): Messages =>
  createChat<typeof agentTools>()
    .user("List")
    .assistant(({ writer }) => {
      const lookup = writer.tool("list_files", { input: {} });

      if (state === "complete") {
        lookup.output({ paths: [] });
      }
    })
    .get();

const turns = (state: "input-complete" | "complete") => (
  <MessageScroller>
    <MessageScrollerViewport>
      <MessageScrollerContent>
        <TranscriptTurns messages={reply(state)} status="streaming" />
      </MessageScrollerContent>
    </MessageScrollerViewport>
  </MessageScroller>
);

// A finished reply under each status the chat can report while it is open, in the composer it
// quotes into.
const Chat = ({ status }: { status: "submitted" | "streaming" | "ready" }) => {
  const session = useComposerSession<ComposerMessage<unknown>>({
    chat: { status },
    send: () => {},
  });

  return (
    <Composer session={session}>
      <Transcript
        threadId="thread"
        messages={reply("complete")}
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

    const { rerender } = render(<Chat status="submitted" />);
    const log = screen.getByRole("log");

    expect(log.getAttribute("aria-busy")).toBe("true");

    rerender(<Chat status="streaming" />);

    expect(log.getAttribute("aria-busy")).toBe("true");

    rerender(<Chat status="ready" />);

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

    const { container, rerender } = render(turns("input-complete"));

    const motions = () =>
      Array.from(
        container.querySelectorAll<HTMLElement>('[data-slot="matrix"]'),
        (matrix) => matrix.dataset.motion
      );

    expect(motions()).toStrictEqual(["radar"]);
    expect(screen.queryByText("Thinking…")).toBeNull();

    rerender(turns("complete"));

    expect(motions()).toStrictEqual(["wave"]);
    expect(screen.getByText("Thinking…")).toBeDefined();
  });
});

const conversation = (): Messages =>
  createChat<typeof agentTools>()
    .user("First question")
    .assistant(({ writer }) => {
      writer.text("First answer.");
    })
    .user("Second question")
    .assistant(({ writer }) => {
      writer.text("Second answer.");
    })
    .get();

const actionsFor = (
  status: "submitted" | "streaming" | "ready",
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

    render(actionsFor("ready", { onRetry }));

    expect(screen.getAllByRole("button", { name: "Copy" })).toHaveLength(4);
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("holds the last reply's actions back until it is done", () => {
    stubResizeObserver();

    const { rerender } = render(
      actionsFor("streaming", { onRetry: vi.fn<() => void>() })
    );

    // Earlier replies are finished, so theirs show. The last one is in place but out of reach.
    expect(rows().at(0)?.dataset.busy).toBeUndefined();
    expect(rows().at(-1)?.dataset.busy).toBe("true");
    expect(rows().at(-1)?.hasAttribute("inert")).toBeTruthy();

    rerender(actionsFor("ready", { onRetry: vi.fn<() => void>() }));

    expect(rows().at(-1)?.dataset.busy).toBeUndefined();
    expect(rows().at(-1)?.hasAttribute("inert")).toBeFalsy();
  });

  it("adds no waiting row to a reply that has text, while the chat catches up", () => {
    stubResizeObserver();

    const { rerender } = render(actionsFor("submitted"));

    expect(screen.getByText("Second answer.")).toBeDefined();
    expect(screen.queryByText("Thinking…")).toBeNull();
    expect(rows().at(-1)?.dataset.busy).toBe("true");

    rerender(actionsFor("ready"));

    expect(screen.queryByText("Thinking…")).toBeNull();
    expect(rows().at(-1)?.dataset.busy).toBeUndefined();
  });

  it("offers none where the chat is only shown", () => {
    stubResizeObserver();

    render(actionsFor("ready", { actions: false }));

    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });
});
