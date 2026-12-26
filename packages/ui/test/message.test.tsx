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

  it.each([
    { type: "busy" } as const,
    { attempt: 1, message: "Overloaded", next: 1000, type: "retry" } as const,
  ])(
    "holds its place but stays out of reach while the session is %o",
    (status) => {
      render(
        <Message>
          <MessageContent>
            <MessageActions status={status}>
              <MessageAction label="Retry">
                <Icon name="refresh-ccw" />
              </MessageAction>
            </MessageActions>
          </MessageContent>
        </Message>
      );

      const row = screen.getByRole("toolbar", { hidden: true });

      expect(Object.hasOwn(row.dataset, "busy")).toBeTruthy();
      expect(row.hasAttribute("inert")).toBeTruthy();
    }
  );

  it.each([{ type: "idle" } as const])(
    "is there once the session is %o",
    (status) => {
      render(
        <Message>
          <MessageContent>
            <MessageActions status={status}>
              <MessageAction label="Retry">
                <Icon name="refresh-ccw" />
              </MessageAction>
            </MessageActions>
          </MessageContent>
        </Message>
      );

      const row = screen.getByRole("toolbar");

      expect(Object.hasOwn(row.dataset, "busy")).toBeFalsy();
      expect(row.hasAttribute("inert")).toBeFalsy();
    }
  );
});
