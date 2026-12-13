import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Button } from "#components/button";
import { ButtonGroup } from "#components/button-group";

describe(Button, () => {
  it("keeps the link role when given a destination", () => {
    render(<Button href="/docs">Docs</Button>);

    expect(screen.getByRole("link", { name: "Docs" }).dataset.slot).toBe(
      "button"
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("defaults to a native button of type button and keeps a given type", () => {
    render(
      <>
        <Button>Plain</Button>
        <Button type="submit">Send</Button>
      </>
    );

    expect(
      screen.getByRole("button", { name: "Plain" }).getAttribute("type")
    ).toBe("button");
    expect(
      screen.getByRole("button", { name: "Send" }).getAttribute("type")
    ).toBe("submit");
  });

  it("renders a custom target with the button role", () => {
    render(
      <Button nativeButton={false} render={<span />}>
        Custom
      </Button>
    );
    const button = screen.getByRole("button", { name: "Custom" });

    expect(button.tagName).toBe("SPAN");
    expect(button.dataset.slot).toBe("button");
  });

  it("passes its ref to the element, with or without a hotkey", () => {
    const plain = createRef<HTMLButtonElement>();
    const bound = createRef<HTMLButtonElement>();

    render(
      <>
        <Button ref={plain}>Plain</Button>
        <Button ref={bound} hotkey="Shift+K">
          Bound
        </Button>
      </>
    );

    expect(plain.current).toBe(screen.getByRole("button", { name: "Plain" }));
    expect(bound.current).toBe(screen.getByRole("button", { name: "Bound" }));
  });

  it("lets a click handler prevent the form submit", () => {
    const submitted = vi.fn<() => void>();

    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted();
        }}
      >
        <Button
          type="submit"
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Send
        </Button>
      </form>
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(submitted).not.toHaveBeenCalled();
  });

  it("stays focusable while disabled when asked", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button disabled focusableWhenDisabled onClick={onClick}>
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });
    button.focus();
    fireEvent.click(button);

    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("clicks itself on its hotkey and names the shortcut", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button hotkey="Shift+K" onClick={onClick}>
        Open
      </Button>
    );
    const button = screen.getByRole("button", { name: "Open" });
    fireEvent.keyDown(document, { code: "KeyK", key: "K", shiftKey: true });

    expect(button.getAttribute("aria-keyshortcuts")).toBe("Shift+K");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("ignores its hotkey while disabled", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button disabled hotkey="Shift+K" onClick={onClick}>
        Open
      </Button>
    );
    fireEvent.keyDown(document, { code: "KeyK", key: "K", shiftKey: true });

    expect(
      screen
        .getByRole("button", { name: "Open" })
        .hasAttribute("aria-keyshortcuts")
    ).toBeFalsy();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("inherits the group size unless it sets its own", () => {
    render(
      <ButtonGroup size="sm">
        <Button>Inherited</Button>
        <Button size="xs">Own</Button>
      </ButtonGroup>
    );

    expect(screen.getByRole("button", { name: "Inherited" }).dataset.size).toBe(
      "sm"
    );
    expect(screen.getByRole("button", { name: "Own" }).dataset.size).toBe("xs");
  });

  it("keeps a plain button's children as its direct content", () => {
    render(
      <Button>
        <svg aria-hidden data-testid="glyph" />
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });

    expect(screen.getByTestId("glyph").parentElement).toBe(button);
    expect(button.lastChild?.textContent).toBe("Save");
  });

  it("is the group's direct slotted child", () => {
    render(
      <ButtonGroup>
        <Button>First</Button>
        <Button onClick={() => {}}>Last</Button>
      </ButtonGroup>
    );
    const group = screen.getByRole("group");

    expect([...group.children]).toStrictEqual(screen.getAllByRole("button"));
  });
});
