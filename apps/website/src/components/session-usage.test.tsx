// @vitest-environment jsdom
import { initialView, showcaseTurn } from "@erbium/showcase/scripted-session";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { scriptedRun } from "@/chat/agent";
import { target } from "@/chat/tools";

import { SessionUsage } from "./session-usage";

const completed = (model: string) =>
  scriptedRun(initialView, {
    id: "request",
    sessionId: initialView.sessionId,
    version: 1,
    action: {
      _tag: "Start",
      prompt: { text: "Hello" },
      target: { ...target, model },
    },
  }).at(-1)?.view ?? initialView;

describe("session usage", () => {
  afterEach(cleanup);

  it.each([
    ["workspace", "32K"],
    ["quick", "8K"],
  ])("uses the last input against the %s limit", (model, limit) => {
    const view = completed(model);
    render(
      <SessionUsage
        view={{
          ...view,
          usage: [
            ...view.usage,
            {
              attemptId: "another",
              value: { _tag: "Usage", inputTokens: 7000, outputTokens: 5 },
            },
          ],
        }}
      />
    );

    expect(
      screen.getByRole("button", { name: `Last input: 4.8K / ${limit}` })
    ).not.toBeNull();
  });

  it("omits stale, missing and unknown measurements", () => {
    const view = completed("workspace");
    const { rerender } = render(<SessionUsage view={initialView} />);

    for (const snapshot of [
      { ...view, state: "working" as const },
      { ...view, usage: [] },
      { ...view, turn: { ...showcaseTurn, target } },
      completed("unknown"),
    ]) {
      rerender(<SessionUsage view={snapshot} />);

      expect(screen.queryByRole("button")).toBeNull();
    }
  });
});
