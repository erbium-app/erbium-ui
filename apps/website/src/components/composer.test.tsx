// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Composer } from "./composer";

const paste = (surface: HTMLElement, markdown: string) => {
  fireEvent.paste(surface, {
    clipboardData: {
      files: [],
      getData: (type: string) => (type === "text/plain" ? markdown : ""),
      types: ["text/plain"],
    },
  });
};

describe(Composer, () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn<() => void>();
        unobserve = vi.fn<() => void>();
        disconnect = vi.fn<() => void>();
      }
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders pasted Markdown, sends on Enter and resets the draft", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox", { name: "Prompt" });

    paste(surface, "## Title\n\n**Important**");
    expect(surface.querySelector("h2")?.textContent).toBe("Title");
    expect(surface.querySelector("strong")?.textContent).toBe("Important");

    fireEvent.keyDown(surface, { key: "Enter", code: "Enter" });
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith("## Title\n\n**Important**");
    });
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("");
    });
  });

  it("keeps an in-progress draft when the previous send completes", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>(() => {
      paste(screen.getByRole("textbox"), " more");
    });

    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox");

    paste(surface, "First");
    fireEvent.keyDown(surface, { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith("First");
    });
    expect(screen.getByRole("textbox").textContent).toContain("more");
  });

  it("keeps a rejected draft and prevents duplicate sends until retry", async () => {
    let fail!: (reason: Error) => void;

    // oxlint-disable-next-line promise/avoid-new -- bridge the run-start callback on ES2023, which lacks Promise.withResolvers.
    const receipt = new Promise<void>((_resolve, reject) => {
      fail = reject;
    });

    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockReturnValueOnce(receipt)
      .mockResolvedValue(undefined);

    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox");
    paste(surface, "Keep this");
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce();
    });
    fireEvent.keyDown(surface, { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    fail(new Error("Disconnected"));
    await screen.findByText(/Send unconfirmed/u);
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(surface.textContent).toBe("Keep this");
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("");
    });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("validates an empty draft and allows retry with the next edit", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox");

    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await expect(
      screen.findByText("Write a prompt for the agent.")
    ).resolves.toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
    paste(surface, "Retry");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith("Retry");
    });
  });

  it("keeps Enter from submitting during streaming and exposes Stop", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    const onStop = vi.fn<() => void>();
    render(<Composer busy onSubmit={onSubmit} onStop={onStop} />);
    const surface = await screen.findByRole("textbox");

    paste(surface, "Draft");
    fireEvent.keyDown(surface, { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onStop).toHaveBeenCalledOnce();
    expect(surface.textContent).toBe("Draft");
  });
});
