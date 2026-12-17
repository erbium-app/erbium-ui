// @vitest-environment jsdom
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { TranscriptTurns } from "./transcript";

type Messages = ComponentProps<typeof TranscriptTurns>["messages"];

const reply = (state: "input-complete" | "complete"): Messages => [
  { id: "prompt", parts: [{ content: "List", type: "text" }], role: "user" },
  {
    id: "reply",
    parts: [
      {
        state,
        arguments: "{}",
        id: "call",
        name: "list_files",
        type: "tool-call",
      },
    ],
    role: "assistant",
  },
];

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

describe(TranscriptTurns, () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows one matrix for the work that is live, between steps too", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly disconnect = vi.fn<() => void>();
        readonly observe = vi.fn<() => void>();
        readonly unobserve = vi.fn<() => void>();
      }
    );

    const { container, rerender } = render(turns("input-complete"));

    const statuses = () =>
      Array.from(
        container.querySelectorAll<HTMLElement>('[data-slot="matrix"]'),
        (matrix) => matrix.dataset.status
      );

    expect(statuses()).toStrictEqual(["input-complete"]);
    expect(screen.queryByText("Thinking…")).toBeNull();

    rerender(turns("complete"));

    expect(statuses()).toStrictEqual(["submitted"]);
    expect(screen.getByText("Thinking…")).toBeDefined();
  });
});
