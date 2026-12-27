import type { ComposerAction } from "@erbium-ui/react-native/session";
import { describe, it, expect, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp } from "#test/render";

import { Composer } from "./composer";
import { TraceItem } from "./trace";

const capabilities = {
  steer: false,
  interrupt: false,
  questions: false,
  approvals: true,
  images: false,
  tools: false,
  streaming: true,
  resume: false,
  nativeFork: false,
  history: [],
  models: [],
};

const turn = {
  id: "t",
  sessionId: "s",
  commandId: "c",
  attemptId: "a",
  target: { agentId: "agent", hostId: "host", revision: 1 },
};

describe("session components", () => {
  it("sends a command action and gates unsupported controls", async () => {
    const onAction = jest.fn<(action: ComposerAction) => void>();

    const props = {
      onAction,
      value: "Hello",
      onValueChange: () => {},
      capabilities,
    };

    await renderApp(
      <Composer.Root {...props} view={{ state: "finished", questions: [] }} />
    );
    await fireEvent.press(screen.getByText("Send"));
    expect(onAction).toHaveBeenCalledWith({
      _tag: "Message",
      prompt: { text: "Hello" },
    });
    await screen.rerender(
      <Composer.Root
        {...props}
        view={{
          turn,
          state: "waitingForPerson",
          questions: [
            { _tag: "Approval", tool: "read", id: "q", prompt: "Allow?" },
          ],
        }}
      />
    );
    expect(screen.queryByText("Stop")).toBeNull();
    await fireEvent.press(screen.getByText("Allow once"));
    expect(onAction).toHaveBeenCalledWith({
      _tag: "Control",
      turnId: "t",
      control: { _tag: "Decision", approved: true, questionId: "q" },
    });
  });
  it("labels incomplete opaque work", async () => {
    await renderApp(
      <TraceItem
        row={{
          attemptId: "a",
          itemId: "i",
          kind: "Opaque",
          status: "incomplete",
        }}
      />
    );
    expect(screen.getByText("Unknown item · incomplete")).toBeTruthy();
  });
});
