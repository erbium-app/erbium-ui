// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import CommentExample from "./variants/comment";

// Selection placement and the caret read rectangles that jsdom cannot measure.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(0, 0, 90, 20),
  getClientRects: () => [new DOMRect(0, 0, 90, 20)],
});

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

Reflect.set(
  globalThis,
  "ResizeObserver",
  class {
    observe = vi.fn<() => void>();
    unobserve = vi.fn<() => void>();
    disconnect = vi.fn<() => void>();
  }
);

Reflect.set(Element.prototype, "getAnimations", () => []);

const click = async (name: string) => {
  const button = await screen.findByRole("button", { name });
  fireEvent.click(button);
};

const write = async (name: string, text: string) => {
  const editor = await screen.findByRole("textbox", { name });
  fireEvent.paste(editor, {
    clipboardData: {
      files: [],
      getData: (type: string) => (type === "text/plain" ? text : ""),
      types: ["text/plain"],
    },
  });
};

const post = async () => {
  render(<CommentExample />);
  const page = await screen.findByRole("textbox", { name: "Draft" });
  act(() => {
    page.focus();
    window.getSelection()?.selectAllChildren(page);
    document.dispatchEvent(new Event("selectionchange"));
  });
  await click("Comment");
  await write("Add a comment", "Start here");
  await click("Post");

  return await screen.findByRole("article");
};

describe("selection discussions", () => {
  afterEach(cleanup);

  it("keeps an unsent reply while editing the original note", async () => {
    const thread = await post();
    await click("Reply");
    await write("Write a reply", "My reply");
    await click("Edit");
    const edit = await screen.findByRole("textbox", { name: "Edit comment" });

    expect(edit.textContent).toBe("Start here");

    await write("Edit comment", "!");
    await click("Save");

    await expect(
      within(thread).findByText("Start here!")
    ).resolves.toBeDefined();
    expect(
      screen.getByRole("textbox", { name: "Write a reply" }).textContent
    ).toBe("My reply");

    await click("Reply");

    await expect(within(thread).findByText("My reply")).resolves.toBeDefined();
    expect(
      within(thread).getAllByRole("button", { name: "Edit" })
    ).toHaveLength(2);
  });

  it("undoes an edit without changing the open reply or the page", async () => {
    await post();
    const page = screen.getByRole("textbox", { name: "Draft" });
    const original = page.textContent;
    await click("Reply");
    await write("Write a reply", "Keep me");
    await click("Edit");
    await write("Edit comment", "!");
    const edit = screen.getByRole("textbox", { name: "Edit comment" });

    expect(edit.textContent).toBe("Start here!");

    fireEvent.keyDown(edit, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(edit.textContent).toBe("Start here");
    expect(
      screen.getByRole("textbox", { name: "Write a reply" }).textContent
    ).toBe("Keep me");
    expect(page.textContent).toBe(original);
  });

  it("discards a cancelled edit and returns focus", async () => {
    const thread = await post();
    await click("Edit");
    await write("Edit comment", " discarded");
    await click("Cancel");
    await waitFor(() => {
      expect(document.activeElement).toBe(
        within(thread).getByRole("button", { name: "Edit" })
      );
    });

    expect(within(thread).getByText("Start here")).toBeDefined();
  });
});
