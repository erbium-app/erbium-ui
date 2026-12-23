import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Composer, createComposerDraft, useComposerRequest } from "./index";

const Prompt = ({ requests }: { requests: readonly { id: string }[] }) => {
  const request = useComposerRequest(requests);

  return request ? <output>{request.id}</output> : <Composer.Input />;
};

const view = (...ids: string[]) => (
  <Composer.Root
    scopeKey="A"
    label="Prompt"
    defaultValue={
      createComposerDraft({
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Draft" }] },
        ],
      }).document
    }
    onSubmit={() => {}}
  >
    <Prompt requests={ids.map((id) => ({ id }))} />
  </Composer.Root>
);

const wait = (time: number) => {
  act(() => {
    vi.advanceTimersByTime(time);
  });
};

const shown = () => screen.queryByRole("status")?.textContent;

describe(useComposerRequest, () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("waits for a pause in typing, then shows one request at a time", () => {
    const { rerender } = render(view());
    wait(0);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "a" });
    rerender(view("one", "two"));
    wait(1000);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "b" });
    wait(1000);

    expect(shown()).toBeUndefined();

    wait(500);

    expect(shown()).toBe("one");

    rerender(view("two"));

    expect(shown()).toBe("two");
  });

  it("counts the key that sends the draft, and keys typed elsewhere", () => {
    const { rerender } = render(view());
    wait(0);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    rerender(view("one"));
    wait(1000);
    fireEvent.keyDown(document.body, { key: "a" });
    wait(1000);

    expect(shown()).toBeUndefined();

    wait(500);

    expect(shown()).toBe("one");
  });

  it("keeps the one on screen when another comes first, and the draft behind it", () => {
    const { rerender } = render(view("one"));
    wait(0);
    rerender(view("zero", "one"));
    wait(0);

    expect(shown()).toBe("one");

    rerender(view());
    wait(100);

    expect(screen.getByRole("textbox").textContent).toBe("Draft");
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
  });
});
