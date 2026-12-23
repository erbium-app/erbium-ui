import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Composer, createComposerDraft, useComposerTypingFocus } from "./index";

const Typing = ({ enabled }: { enabled?: boolean }) => {
  useComposerTypingFocus(enabled);

  return null;
};

const Prompt = ({
  label,
  enabled,
  readOnly,
}: {
  label: string;
  enabled?: boolean;
  readOnly?: boolean;
}) => (
  <Composer.Root
    scopeKey={label}
    label={label}
    readOnly={readOnly}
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
    <Typing enabled={enabled} />
    <Composer.Input />
  </Composer.Root>
);

const find = async (name: string) =>
  await screen.findByRole("textbox", { name });

const leave = () => {
  act(() => {
    // Back to the page, as after a click on it.
    if (document.activeElement instanceof HTMLElement) {
      // oxlint-disable-next-line github/no-blur -- the case under test is a page with nothing focused.
      document.activeElement.blur();
    }
  });
};

const press = (key: string, options: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key,
    ...options,
  });

/** A key that a page shortcut has already handled. */
const pressHandled = (key: string) => {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
  });

  event.preventDefault();
  document.body.dispatchEvent(event);
};

describe("typing anywhere", () => {
  it("focuses the end of the draft on a printable key", async () => {
    render(<Prompt label="One" />);
    const input = await find("One");

    press("a");

    expect(document.activeElement).toBe(input);
    expect(document.getSelection()?.anchorOffset).toBe("Draft".length);
  });

  it.each([
    ["a modifier", "a", { metaKey: true }],
    ["a named key", "Enter", {}],
    ["space, which scrolls", " ", {}],
    ["an input method", "a", { isComposing: true }],
  ])("ignores %s", async (_name, key, options) => {
    render(<Prompt label="One" />);
    await find("One");

    press(key, options);

    expect(document.activeElement).toBe(document.body);
  });

  it("leaves keys to controls and handled shortcuts", async () => {
    render(
      <>
        <button type="button">Other</button>
        <Prompt label="One" />
      </>
    );

    await find("One");
    const button = screen.getByRole("button", { name: "Other" });
    button.focus();
    press("a");

    expect(document.activeElement).toBe(button);

    leave();

    pressHandled("a");

    expect(document.activeElement).toBe(document.body);
  });

  it("stays out of the way when turned off or read-only", async () => {
    const { rerender } = render(<Prompt label="Two" enabled={false} />);
    await find("Two");
    press("a");

    expect(document.activeElement).toBe(document.body);

    rerender(<Prompt label="Three" readOnly />);
    await find("Three");
    press("a");

    expect(document.activeElement).toBe(document.body);
  });

  it("prefers the composer used last, and one that is not behind a dialog", async () => {
    render(
      <>
        <div data-testid="page">
          <Prompt label="One" />
        </div>
        <Prompt label="Two" />
      </>
    );

    const one = await find("One");
    const two = await find("Two");

    act(() => {
      one.focus();
    });
    leave();
    press("a");

    expect(document.activeElement).toBe(one);

    leave();

    screen.getByTestId("page").setAttribute("inert", "");
    press("a");

    expect(document.activeElement).toBe(two);
  });
});
