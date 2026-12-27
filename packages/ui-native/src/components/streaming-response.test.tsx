import type {
  SessionItem,
  SessionView,
  Turn,
} from "@erbium-ui/react-native/session";
import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp } from "#test/render";

import {
  StreamingResponse,
  StreamingResponseContent,
  StreamingResponseError,
  StreamingResponsePending,
} from "./streaming-response";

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

describe("StreamingResponse", () => {
  it("renders Working directly with a view before the first row", async () => {
    await renderApp(<StreamingResponsePending view={view()} />);

    expect(screen.getByText("Working")).toBeTruthy();
  });

  it.each([
    ["waitingForPerson", "Needs an answer"],
    ["waitingForChildren", "Waiting for children"],
  ] as const)("says %s waits", async (state, label) => {
    await renderApp(<StreamingResponsePending view={view({ state })} />);

    expect(screen.getByText(label)).toBeTruthy();
  });

  it("waits before text arrives, then shows the preview", async () => {
    const { rerender } = await renderApp(
      <StreamingResponse row={textRow()} view={view()} />
    );

    expect(screen.getByText("Working")).toBeTruthy();

    await rerender(
      <StreamingResponse
        row={textRow({ preview: preview("A **bold wo") })}
        view={view()}
      />
    );

    expect(screen.queryByText("Working")).toBeNull();
    expect(screen.getByText("bold wo")).toBeTruthy();
  });

  it("reads settled Text before a preview and ignores historical live status", async () => {
    await renderApp(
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

    await screen.unmount();
    await renderApp(
      <StreamingResponse
        row={textRow({
          attemptId: otherTurn.attemptId,
          status: "completed",
          item: { _tag: "Text", id: "text", text: "Old reply" },
        })}
        view={view()}
      />
    );

    expect(screen.getByText("Old reply")).toBeTruthy();
    expect(screen.queryByText("Working")).toBeNull();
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
  ] as const)("shows the terminal summary", async (overrides, text) => {
    await renderApp(
      <StreamingResponse row={settledText("partial")} view={view(overrides)} />
    );

    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByText("partial")).toBeTruthy();
  });

  it("says Outcome unknown for an uncertain end", async () => {
    await renderApp(
      <StreamingResponse
        row={settledText("partial")}
        view={view({
          state: "failed",
          end: {
            _tag: "Ended",
            outcome: "failed",
            summary: "Lost",
            uncertain: true,
          },
        })}
      />
    );

    expect(screen.getByText("Outcome unknown")).toBeTruthy();
    expect(screen.getByText("Lost")).toBeTruthy();
  });

  it("marks an unfinished row Incomplete", async () => {
    await renderApp(
      <StreamingResponse
        row={textRow({ status: "incomplete" })}
        view={view({ state: "stopped" })}
      />
    );

    expect(screen.getByText("Incomplete")).toBeTruthy();
  });

  it("never fails the turn because a tool failed", async () => {
    await renderApp(
      <StreamingResponse
        row={textRow({
          kind: "Tool",
          status: "failed",
          item: {
            _tag: "Tool",
            id: "text",
            name: "read",
            status: "failed",
            text: "nope",
          },
        })}
        view={view()}
      >
        <StreamingResponseError />
      </StreamingResponse>
    );

    expect(screen.queryByText(/failed/iu)).toBeNull();
  });

  it("lets Error children replace the terminal text", async () => {
    await renderApp(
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

  it("renders plain text without session state", async () => {
    await renderApp(<StreamingResponse text="Saved **Markdown**" />);

    expect(screen.getByText("Markdown")).toBeTruthy();
    expect(screen.queryByText("Working")).toBeNull();
  });

  it("hands links and code to the app", async () => {
    const onLinkPress = jest.fn<(href: string) => void>();
    const onCopyCode = jest.fn<(code: string) => undefined>();

    await renderApp(
      <StreamingResponse
        text={"[Docs](https://erbium.app)\n\n```sh\nbun run deploy\n```"}
      >
        <StreamingResponseContent
          onCopyCode={onCopyCode}
          onLinkPress={onLinkPress}
        />
      </StreamingResponse>
    );
    await fireEvent.press(screen.getByRole("link", { name: "Docs" }));
    await fireEvent.press(screen.getByRole("button", { name: "Copy code" }));

    expect(onLinkPress).toHaveBeenCalledWith("https://erbium.app");
    expect(onCopyCode).toHaveBeenCalledWith("bun run deploy");
  });

  it("does not load a remote image or follow an unsafe link", async () => {
    await renderApp(
      <StreamingResponse
        text={
          "![Chart](https://evil.example/?data=1)\n\n[Run](javascript:alert)"
        }
      />
    );

    expect(JSON.stringify(screen.toJSON())).not.toMatch(/evil|javascript/u);
  });
});
