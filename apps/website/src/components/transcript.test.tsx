// @vitest-environment jsdom
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { createChat } from "@shadcn/helpers/tanstack-ai";
import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type { agentTools } from "@/chat/tools";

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
  <MessageScrollerProvider>
    <MessageScroller>
      <MessageScrollerViewport>
        <MessageScrollerContent>
          <TranscriptTurns messages={reply(state)} status="streaming" />
        </MessageScrollerContent>
      </MessageScrollerViewport>
    </MessageScroller>
  </MessageScrollerProvider>
);

// A finished reply under each status the chat can report while it is open.
const transcript = (status: "submitted" | "streaming" | "ready") => (
  <Transcript threadId="thread" messages={reply("complete")} status={status} />
);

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

    const { rerender } = render(transcript("submitted"));
    const log = screen.getByRole("log");

    expect(log.getAttribute("aria-busy")).toBe("true");

    rerender(transcript("streaming"));

    expect(log.getAttribute("aria-busy")).toBe("true");

    rerender(transcript("ready"));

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
