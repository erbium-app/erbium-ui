import type { SessionItem, SessionView, Turn } from "@erbium-ui/react/session";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { CopyButton } from "#blocks/copy-button";
import { Icon } from "#components/icon";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
} from "#components/message";
import { TooltipProvider } from "#components/tooltip";

const actions = (onRetry = vi.fn<() => void>()) => (
  <TooltipProvider>
    <Message>
      <MessageContent>
        <MessageActions>
          <MessageAction label="Copy" render={<CopyButton value="Hello" />} />
          <MessageAction label="Retry" onClick={onRetry}>
            <Icon name="refresh-ccw" />
          </MessageAction>
          <MessageAction label="Fork" disabled>
            <Icon name="git-fork" />
          </MessageAction>
        </MessageActions>
      </MessageContent>
    </Message>
  </TooltipProvider>
);

const target = { agentId: "build", hostId: "host", revision: 1 } as const;

const turn: Turn = {
  sessionId: "session",
  id: "turn",
  attemptId: "attempt",
  commandId: "command",
  target,
};

const otherTurn: Turn = {
  ...turn,
  id: "older-turn",
  attemptId: "older-attempt",
  commandId: "older-command",
};

const view = (overrides: Partial<SessionView> = {}): SessionView => ({
  sessionId: "session",
  seq: 1,
  state: "working",
  turn,
  turns: [turn],
  items: [],
  questions: [],
  messages: [],
  usage: [],
  children: [],
  nativeChildren: [],
  handoffs: [],
  ...overrides,
});

const settledRow = (overrides: Partial<SessionItem> = {}): SessionItem => ({
  attemptId: turn.attemptId,
  itemId: "text",
  kind: "Text",
  status: "completed",
  item: { _tag: "Text", id: "text", text: "Hello" },
  ...overrides,
});

const liveRow: SessionItem = {
  attemptId: turn.attemptId,
  itemId: "text",
  kind: "Text",
  status: "streaming",
};

const actionsFor = (sessionView: SessionView, row?: SessionItem) => (
  <Message>
    <MessageContent>
      <MessageActions row={row} view={sessionView}>
        <MessageAction label="Copy" render={<CopyButton value="Hello" />} />
        <MessageAction label="Retry">
          <Icon name="refresh-ccw" />
        </MessageAction>
      </MessageActions>
    </MessageContent>
  </Message>
);

describe(MessageActions, () => {
  it("names the toolbar and each action", () => {
    render(actions());

    expect(
      screen.getByRole("toolbar", { name: "Message actions" })
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDefined();
  });

  it("is one tab stop, and the arrow keys move between actions", async () => {
    const user = userEvent.setup();

    render(
      <>
        <button type="button">Before</button>
        {actions()}
        <button type="button">After</button>
      </>
    );

    await user.tab();
    await user.tab();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Copy" })
    );

    await user.keyboard("{ArrowRight}");

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Retry" })
    );

    await user.tab();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "After" })
    );
  });

  it("keeps a disabled action in the row, focusable, and ignores its click", async () => {
    const user = userEvent.setup();
    const onFork = vi.fn<() => void>();

    render(
      <MessageActions>
        <MessageAction label="Fork" disabled onClick={onFork}>
          <Icon name="git-fork" />
        </MessageAction>
      </MessageActions>
    );

    const fork = screen.getByRole("button", { name: "Fork" });

    expect(fork.dataset.disabled).toBeDefined();
    expect(fork.getAttribute("aria-disabled")).toBe("true");

    await user.click(fork);

    expect(onFork).not.toHaveBeenCalled();
  });

  it("runs an action's click", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn<() => void>();

    render(actions(onRetry));
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("waits before the first tooltip, then opens the next one at once", async () => {
    const user = userEvent.setup();

    render(actions());
    await user.hover(screen.getByRole("button", { name: "Copy" }));

    expect(screen.queryByText("Copy")).toBeNull();
    await expect(screen.findByText("Copy")).resolves.toBeDefined();

    await user.hover(screen.getByRole("button", { name: "Retry" }));

    // No wait this time: the root provider opens a neighbour while the first is still fresh.
    expect(screen.getByText("Retry")).toBeDefined();
  });

  it("hides mutating actions while the response can still change, keeping Copy on settled text", () => {
    const { container } = render(actionsFor(view(), settledRow()));

    const toolbar = container.querySelector<HTMLElement>(
      '[data-slot="message-actions"]'
    );

    expect(toolbar?.dataset.busy).toBeUndefined();
    expect(toolbar?.hasAttribute("inert")).toBeFalsy();
    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it.each([
    { state: "waitingForPerson" as const },
    { state: "waitingForChildren" as const },
    {
      end: {
        _tag: "Ended" as const,
        outcome: "failed" as const,
        summary: "",
        uncertain: true,
      },
      state: "failed" as const,
    },
  ])("hides mutating actions for %o", (overrides) => {
    const { container } = render(actionsFor(view(overrides), settledRow()));

    const toolbar = container.querySelector<HTMLElement>(
      '[data-slot="message-actions"]'
    );

    expect(toolbar?.hasAttribute("inert")).toBeFalsy();
    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it("hides every action while a live row has no settled text yet", () => {
    const { container } = render(actionsFor(view(), liveRow));
    const toolbar = screen.getByRole("toolbar", { hidden: true });

    expect(toolbar?.dataset.busy).toBeDefined();
    expect(toolbar?.hasAttribute("inert")).toBeTruthy();
    expect(container.querySelector('[data-slot="message-actions"]')).toBe(
      toolbar
    );
  });

  it("keeps actions on a finished message and on a historical turn", () => {
    const { rerender } = render(
      actionsFor(view({ state: "finished" }), settledRow())
    );

    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDefined();

    rerender(
      actionsFor(view(), settledRow({ attemptId: otherTurn.attemptId }))
    );

    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDefined();
  });

  it("leaves visibility to the caller without a view", () => {
    render(actions());

    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDefined();
  });
});
