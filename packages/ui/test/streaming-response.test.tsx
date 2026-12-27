import type { SessionItem, SessionView, Turn } from "@erbium-ui/react/session";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import {
  StreamingResponse,
  StreamingResponseActions,
  StreamingResponseError,
  StreamingResponsePending,
} from "#blocks/streaming-response";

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

const textRow = (overrides: Partial<SessionItem> = {}): SessionItem => ({
  attemptId: turn.attemptId,
  itemId: "text",
  kind: "Text",
  status: "streaming",
  ...overrides,
});

const settledText = (text: string): SessionItem =>
  textRow({
    status: "completed",
    item: { _tag: "Text", id: "text", text },
  });

const preview = (text: string) => ({
  _tag: "Preview" as const,
  itemId: "text",
  revision: 1,
  text,
});

describe(StreamingResponsePending, () => {
  it("renders Working directly with a view before the first row", () => {
    render(<StreamingResponsePending view={view()} />);

    const status = screen.getByRole("status");

    expect(status.textContent).toBe("Working");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.querySelector('[data-slot="marker-icon"]')).not.toBeNull();
    expect(screen.getByText("Working").className).toContain("shimmer");
  });

  it.each([
    ["waitingForPerson", "Needs an answer"],
    ["waitingForChildren", "Waiting for children"],
  ] as const)("says %s waits without a typing indicator", (state, label) => {
    const { container } = render(
      <StreamingResponsePending view={view({ state })} />
    );

    const status = screen.getByRole("status");

    expect(status.textContent).toBe(label);
    expect(container.querySelector('[data-slot="marker-icon"]')).toBeNull();
    expect(screen.getByText(label).className).not.toContain("shimmer");
  });

  it("does not show while waiting only on a historical row", () => {
    render(
      <StreamingResponsePending
        row={textRow({
          attemptId: otherTurn.attemptId,
          item: { _tag: "Text", id: "text", text: "Old" },
        })}
        view={view()}
      />
    );

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("marks an unfinished row Incomplete without a live status", () => {
    render(
      <StreamingResponse
        view={view({ state: "stopped" })}
        row={textRow({ status: "incomplete" })}
      />
    );

    expect(screen.getByText("Incomplete")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("accepts a caller's label", () => {
    render(
      <StreamingResponsePending view={view()}>
        Searching the files…
      </StreamingResponsePending>
    );

    expect(screen.getByText("Searching the files…")).toBeTruthy();
  });
});

describe(StreamingResponse, () => {
  it("shows saved Markdown in plain text mode without session state", () => {
    const { container } = render(
      <StreamingResponse text="Saved **Markdown**" />
    );

    expect(screen.getByText("Saved **Markdown**")).toBeTruthy();
    expect(
      container.querySelector('[data-slot="streaming-response-pending"]')
    ).toBeNull();
    expect(
      container.querySelector('[data-slot="streaming-response-error"]')
    ).toBeNull();
    expect(
      container.querySelector<HTMLElement>('[data-slot="streaming-response"]')
        ?.dataset.state
    ).toBeUndefined();
  });

  it("shows Working before a row has text and then shows the text", () => {
    const empty = textRow();

    const { rerender } = render(
      <StreamingResponse row={empty} view={view()} />
    );

    expect(screen.getByText("Working")).toBeTruthy();
    expect(screen.queryByText("preview")).toBeNull();

    rerender(
      <StreamingResponse
        row={textRow({ preview: preview("preview") })}
        view={view()}
      />
    );

    expect(screen.queryByText("Working")).toBeNull();
    expect(screen.getByText("preview")).toBeTruthy();
  });

  it("reads settled Text before a preview", () => {
    render(
      <StreamingResponse
        row={textRow({
          item: { _tag: "Text", id: "text", text: "settled" },
          preview: preview("preview"),
        })}
        view={view({ state: "finished" })}
      />
    );

    expect(screen.getByText("settled")).toBeTruthy();
    expect(screen.queryByText("preview")).toBeNull();
  });

  it("keeps historical content static and out of the live status", async () => {
    const { container } = render(
      <StreamingResponse
        row={textRow({
          attemptId: otherTurn.attemptId,
          status: "completed",
          item: { _tag: "Text", id: "text", text: "Old reply" },
        })}
        view={view()}
      />
    );

    await expect(screen.findByText("Old reply")).resolves.toBeTruthy();
    expect(screen.queryByText("Working")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      container
        .querySelector('[data-slot="streaming-response-content"]')
        ?.getAttribute("aria-busy")
    ).toBeNull();
  });

  it.each([
    [
      {
        state: "failed",
        end: { _tag: "Ended", outcome: "failed", summary: "Model failed" },
      },
      "Model failed",
    ],
    [
      {
        state: "failed",
        end: { _tag: "Ended", outcome: "failed", summary: "" },
      },
      "The response failed.",
    ],
    [
      {
        state: "stopped",
        end: { _tag: "Ended", outcome: "stopped", summary: "" },
      },
      "Stopped",
    ],
    [{ state: "failed" }, "The response failed."],
  ] as const)(
    "shows the terminal summary when the turn did not finish",
    (overrides, text) => {
      render(
        <StreamingResponse
          row={settledText("partial")}
          view={view(overrides)}
        />
      );

      expect(screen.getByText(text)).toBeTruthy();
      expect(screen.getByText("partial")).toBeTruthy();
    }
  );

  it("says Outcome unknown before any summary for an uncertain end", () => {
    render(
      <StreamingResponse
        row={settledText("partial")}
        view={view({
          state: "failed",
          end: {
            _tag: "Ended",
            outcome: "failed",
            summary: "Lost the receipt",
            uncertain: true,
          },
        })}
      />
    );

    expect(screen.getByText("Outcome unknown")).toBeTruthy();
    expect(screen.getByText("Lost the receipt")).toBeTruthy();
  });

  it("never fails the turn because a tool failed", () => {
    const tool = textRow({
      kind: "Tool",
      status: "failed",
      item: {
        _tag: "Tool",
        id: "text",
        name: "read",
        status: "failed",
        text: "nope",
      },
    });

    render(
      <StreamingResponse row={tool} view={view()}>
        <StreamingResponseError />
      </StreamingResponse>
    );

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/failed/iu)).toBeNull();
  });

  it("lets Error children replace the terminal text", () => {
    render(
      <StreamingResponse
        row={settledText("partial")}
        view={view({
          state: "failed",
          end: { _tag: "Ended", outcome: "failed", summary: "Model failed" },
        })}
      >
        <StreamingResponseError>Try again later</StreamingResponseError>
      </StreamingResponse>
    );

    expect(screen.getByText("Try again later")).toBeTruthy();
    expect(screen.queryByText("Model failed")).toBeNull();
  });

  it("holds actions while the reply can still change and releases them when it settles", () => {
    const row = textRow({ preview: preview("partial") });

    const { container, rerender } = render(
      <StreamingResponse row={row} view={view()}>
        <StreamingResponseActions>Copy</StreamingResponseActions>
      </StreamingResponse>
    );

    const actions = () =>
      container.querySelector<HTMLElement>(
        '[data-slot="streaming-response-actions"]'
      );

    expect(actions()?.dataset.busy).toBeDefined();
    expect(actions()?.hasAttribute("inert")).toBeTruthy();

    rerender(
      <StreamingResponse
        row={settledText("done")}
        view={view({ state: "finished" })}
      >
        <StreamingResponseActions>Copy</StreamingResponseActions>
      </StreamingResponse>
    );

    expect(actions()?.dataset.busy).toBeUndefined();
    expect(actions()?.hasAttribute("inert")).toBeFalsy();
  });

  it("keeps historical actions released while a later turn is working", () => {
    const { container } = render(
      <StreamingResponse
        row={textRow({
          attemptId: otherTurn.attemptId,
          status: "completed",
          item: { _tag: "Text", id: "text", text: "Old" },
        })}
        view={view()}
      >
        <StreamingResponseActions>Copy</StreamingResponseActions>
      </StreamingResponse>
    );

    const actions = container.querySelector<HTMLElement>(
      '[data-slot="streaming-response-actions"]'
    );

    expect(actions?.dataset.busy).toBeUndefined();
  });
});
