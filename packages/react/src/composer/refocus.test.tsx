import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Composer } from "./index";
import type { ComposerRootProps } from "./index";

const open = async (props: Pick<ComposerRootProps, "history"> = {}) => {
  render(
    <>
      <Composer.Root
        scopeKey="A"
        label="Prompt"
        defaultValue="first"
        onSubmit={() => {}}
        {...props}
      >
        <Composer.Input />
        <Composer.Submit>Send</Composer.Submit>
      </Composer.Root>
      <button type="button">Elsewhere</button>
    </>
  );

  return await screen.findByRole("textbox");
};

const nextBox = async (sent: HTMLElement) =>
  await waitFor(() => {
    const box = screen.getByRole("textbox");

    expect(box).not.toBe(sent);

    return box;
  });

const pressEnter = (box: HTMLElement) => {
  act(() => {
    box.focus();
    fireEvent.keyDown(box, { key: "Enter" });
  });
};

describe("the draft after a send", () => {
  it("keeps the focus, and Up brings the prompt back without a history", async () => {
    const sent = await open();
    pressEnter(sent);
    const box = await nextBox(sent);
    await waitFor(() => {
      expect(document.activeElement).toBe(box);
    });

    expect(box.textContent).toBe("");

    fireEvent.keyDown(box, { key: "ArrowUp" });

    expect(box.textContent).toBe("first");
  });

  it("takes the focus from the send button, pressed by pointer or keyboard", async () => {
    const sent = await open();
    const button = screen.getByRole("button", { name: "Send" });
    sent.focus();

    // The pointer leaves the focus in the draft.
    expect(fireEvent.mouseDown(button)).toBeFalsy();

    button.focus();
    fireEvent.click(button, { detail: 0 });
    const box = await nextBox(sent);
    await waitFor(() => {
      expect(document.activeElement).toBe(box);
    });
  });

  it("leaves the focus elsewhere when the reader has moved on", async () => {
    const sent = await open();
    pressEnter(sent);
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    await nextBox(sent);
    await act(async () => {
      // oxlint-disable-next-line promise/avoid-new -- focusing waits for a frame.
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    });

    expect(document.activeElement).toBe(elsewhere);
  });

  it("recalls only the host's history when there is one", async () => {
    const sent = await open({ history: [] });
    pressEnter(sent);
    const box = await nextBox(sent);
    fireEvent.keyDown(box, { key: "ArrowUp" });

    expect(box.textContent).toBe("");
  });
});
