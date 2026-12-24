import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { CopyButton, CopyMenuItem } from "#blocks/copy-button";
import type { CopyButtonProps } from "#blocks/copy-button";
import { InputGroup, InputGroupButton } from "#components/input-group";
import { Menu, MenuContent, MenuList, MenuTrigger } from "#components/menu";
import { toast } from "#components/toast";

const settle = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

const stubClipboard = () => {
  const writeText = vi
    .fn<(text: string) => Promise<void>>()
    .mockResolvedValue();

  vi.stubGlobal("navigator", { clipboard: { writeText } });

  return writeText;
};

const announced = () => screen.getByRole("status").textContent;

describe(CopyButton, () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("writes once while a copy is outstanding", async () => {
    const writeText = stubClipboard();

    render(<CopyButton value="token" />);
    const button = screen.getByRole("button", { name: "Copy" });
    fireEvent.click(button);
    fireEvent.click(button);
    await settle();

    expect(writeText).toHaveBeenCalledExactlyOnceWith("token");
  });

  it("returns to idle after its timeout", async () => {
    stubClipboard();

    render(<CopyButton value="token" timeout={100} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    const copied = announced();
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(copied).not.toBe("");
    expect(announced()).toBe("");
  });

  it("keeps the result with a zero timeout", async () => {
    stubClipboard();

    render(<CopyButton value="token" timeout={0} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    const copied = announced();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(announced()).toBe(copied);
    expect(copied).not.toBe("");
  });

  it("copies again while showing a result", async () => {
    const writeText = stubClipboard();

    render(<CopyButton value="token" />);
    const button = screen.getByRole("button", { name: "Copy" });
    fireEvent.click(button);
    await settle();
    fireEvent.click(button);
    await settle();

    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it("reports a failed write once and lets the user retry", async () => {
    const writeText = stubClipboard();
    const failure = new Error("denied");
    writeText.mockRejectedValueOnce(failure);
    const onError = vi.fn<NonNullable<CopyButtonProps["onError"]>>();

    render(<CopyButton value="token" onError={onError} />);
    const button = screen.getByRole("button", { name: "Copy" });
    fireEvent.click(button);
    await settle();
    const failed = announced();
    fireEvent.click(button);
    await settle();

    expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
    expect(failed).not.toBe(announced());
    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it("reports a failed write to reportError without onError", async () => {
    const report = vi.fn<typeof globalThis.reportError>();
    vi.stubGlobal("reportError", report);
    const failure = new Error("denied");
    stubClipboard().mockRejectedValueOnce(failure);

    render(<CopyButton value="token" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();

    expect(report).toHaveBeenCalledExactlyOnceWith(failure);
  });

  it("renders on a server without reportError, such as Node", () => {
    // Stubbing first lets `unstubAllGlobals` restore it.
    vi.stubGlobal("reportError", null);
    Reflect.deleteProperty(globalThis, "reportError");

    expect(renderToString(<CopyButton value="token" />)).toContain(
      'aria-label="Copy"'
    );
  });

  it("clears the result when the value changes", async () => {
    stubClipboard();

    const { rerender } = render(<CopyButton value="first" timeout={0} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    const copied = announced();
    rerender(<CopyButton value="second" timeout={0} />);

    expect(copied).not.toBe("");
    expect(announced()).toBe("");
  });

  it("skips the write when the caller prevents the click", async () => {
    const writeText = stubClipboard();

    render(
      <CopyButton
        value="token"
        onClick={(event) => {
          event.preventDefault();
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();

    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies through a custom target", async () => {
    const writeText = stubClipboard();

    render(
      <InputGroup>
        <CopyButton
          value="token"
          render={<InputGroupButton size="icon-xs" />}
        />
      </InputGroup>
    );
    const button = screen.getByRole("button", { name: "Copy" });
    fireEvent.click(button);
    await settle();

    expect(button.dataset.size).toBe("icon-xs");
    expect(writeText).toHaveBeenCalledExactlyOnceWith("token");
  });
});

describe("CopyButton feedback", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("announces through the button's one status", async () => {
    stubClipboard();

    render(<CopyButton value="token">Copy token</CopyButton>);
    const button = screen.getByRole("button", { name: "Copy token" });
    fireEvent.click(button);
    await settle();

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status").parentElement).toBe(button);
    expect(announced()).toBe("Copied");
    expect(button.dataset.buttonState).toBe("success");
  });
});

describe(CopyMenuItem, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("copies on select and reports the result in a toast after the menu closes", async () => {
    const writeText = stubClipboard();
    const add = vi.spyOn(toast, "add");

    render(
      <Menu defaultOpen>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuList>
            <CopyMenuItem value="https://erbium.app">Copy link</CopyMenuItem>
          </MenuList>
        </MenuContent>
      </Menu>
    );
    fireEvent.click(await screen.findByRole("menuitem", { name: "Copy link" }));
    await settle();

    expect(writeText).toHaveBeenCalledExactlyOnceWith("https://erbium.app");
    expect(add).toHaveBeenCalledExactlyOnceWith({
      title: "Copied",
      type: "success",
    });
  });
});
