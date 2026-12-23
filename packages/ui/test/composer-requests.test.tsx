import { act, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Composer } from "#blocks/composer";

// jsdom does no layout, which ProseMirror measures to keep the caret in view.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(),
  getClientRects: () => [],
});

const view = (...ids: string[]) => (
  <Composer.Root scopeKey="A" label="Prompt" onSubmit={() => {}}>
    <Composer.Frame>
      <Composer.Requests
        requests={ids.map((id) => ({ id }))}
        renderRequest={({ id }) => <p>Request {id}</p>}
      >
        <Composer.Input />
      </Composer.Requests>
    </Composer.Frame>
  </Composer.Root>
);

const settle = () => {
  act(() => {
    vi.advanceTimersByTime(2000);
  });
};

describe("composer requests", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("take the prompt's place in the same frame, and give it back", () => {
    const { rerender } = render(view());
    settle();
    const input = screen.getByRole("textbox");
    act(() => {
      input.focus();
    });

    rerender(view("one", "two"));
    settle();

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Request one")).toBeTruthy();
    expect(document.activeElement).toBe(document.body);

    rerender(view("two"));
    settle();

    expect(screen.getByText("Request two")).toBeTruthy();

    rerender(view());
    settle();

    // The same input, so the draft was never redrawn.
    expect(screen.getByRole("textbox")).toBe(input);
  });
});
