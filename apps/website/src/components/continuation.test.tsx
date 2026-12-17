// @vitest-environment jsdom
import { createMemoryHistory } from "@tanstack/react-router";
import { cleanup, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { continueChat, useContinuation, watchPlace } from "./continuation";

const open = (chatId: string) =>
  renderHook(() => useContinuation(chatId), { wrapper: StrictMode });

describe(useContinuation, () => {
  afterEach(cleanup);

  it("continues the named chat for one mount only", () => {
    continueChat({ chatId: "a", prompt: "Hello" });
    const first = open("a");
    expect(first.result.current).toBe("Hello");
    first.rerender();
    expect(first.result.current).toBe("Hello");
    expect(open("a").result.current).toBeNull();
  });

  it("drops a continuation that another chat supersedes", () => {
    continueChat({ chatId: "a", prompt: "Hello" });
    expect(open("b").result.current).toBeNull();
    expect(open("a").result.current).toBeNull();
  });
});

describe(watchPlace, () => {
  it("notices a move, including back to the same path", () => {
    const history = createMemoryHistory({ initialEntries: ["/"] });
    const stayed = watchPlace(history);
    expect(stayed()).toBeTruthy();
    history.push("/");
    expect(stayed()).toBeFalsy();
  });
});
