// @vitest-environment jsdom
import { createAttachmentManager } from "@erbium-ui/react/attachment-manager";
import { readEditorAttachments } from "@erbium-ui/react/editor/reference";
import { Composer as SharedComposer } from "@erbium/ui/blocks/composer";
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
import { Scratchpad } from "./scratchpad";

const paste = (surface: HTMLElement, markdown: string) => {
  fireEvent.paste(surface, {
    clipboardData: {
      files: [],
      getData: (type: string) => (type === "text/plain" ? markdown : ""),
      types: ["text/plain"],
    },
  });
};

const attachSelection = async (
  onSubmit: (prompt: string) => void | Promise<void>,
  secondary?: (prompt: string) => void
) => {
  render(
    <Scratchpad>
      <Composer receiveSelection onSubmit={onSubmit} />
      {secondary && <Composer onSubmit={secondary} />}
    </Scratchpad>
  );
  fireEvent.click(screen.getByRole("button", { name: "Scratchpad" }));

  const page = await screen.findByRole("textbox", {
    name: "Scratchpad notes",
  });

  const [prompt] = await screen.findAllByRole("textbox", { name: "Prompt" });

  page.focus();
  paste(page, "Only this stays private");
  const text = screen.getByText("Only this stays private").firstChild;

  if (!text) {
    throw new Error("Missing scratchpad text");
  }

  document.getSelection()?.setBaseAndExtent(text, 0, text, 9);
  fireEvent(document, new Event("selectionchange"));
  fireEvent.click(
    await screen.findByRole("button", { name: "Ask about selection" })
  );
  const quote = await screen.findByLabelText("Quoted text");

  return { quote, page, prompt };
};

describe(Composer, () => {
  beforeEach(() => {
    // jsdom has no layout for ProseMirror to measure when focus moves between editors.
    // The attachment strip measures active animations, which jsdom does not implement.
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: () => [],
    });
    Object.defineProperties(Range.prototype, {
      getClientRects: { configurable: true, value: () => [] },
      getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
    });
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
    Reflect.deleteProperty(Element.prototype, "getAnimations");
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
    vi.unstubAllGlobals();
  });

  it("scrolls long attachment rows independently and releases the wheel at the edges", async () => {
    const manager = createAttachmentManager({
      scope: "many",
      upload: async (file) => await Promise.resolve(file.name),
    });

    render(
      <SharedComposer.Root
        scopeKey="many"
        label="Draft"
        attachments={manager}
        target="page"
        onSubmit={({ operationId }) => ({ kind: "accepted", operationId })}
      >
        <SharedComposer.Frame>
          <SharedComposer.Attachments manager={manager} />
          <SharedComposer.Input />
        </SharedComposer.Frame>
      </SharedComposer.Root>
    );
    await screen.findByRole("textbox", { name: "Draft" });
    fireEvent.drop(document.body, {
      dataTransfer: {
        types: ["Files"],
        items: [],
        files: Array.from(
          { length: 10 },
          (_, i) => new File(["data"], `doc-${i}.txt`)
        ),
      },
    });
    const strip = await screen.findByLabelText("Attachments");
    // jsdom has no layout or native scroll bounds.
    Object.defineProperties(strip, {
      clientWidth: { value: 300 },
      scrollWidth: { value: 1600 },
    });

    const wheel = (deltaY: number, deltaX = 0) =>
      fireEvent.wheel(strip, { deltaY, deltaX, cancelable: true });

    expect(wheel(-40)).toBeTruthy();
    expect(wheel(40)).toBeFalsy();
    expect(strip.scrollLeft).toBe(40);
    expect(wheel(40, 20)).toBeTruthy();
    strip.scrollLeft = 1300;
    expect(wheel(40)).toBeTruthy();
  });

  it("plays one sweep on mount and keeps it through edits", async () => {
    const { container } = render(
      <SharedComposer.Root
        scopeKey="beam"
        label="Draft"
        onSubmit={({ operationId }) => ({ kind: "accepted", operationId })}
      >
        <SharedComposer.Frame>
          <SharedComposer.Status />
          <SharedComposer.Input />
        </SharedComposer.Frame>
      </SharedComposer.Root>
    );

    const surface = await screen.findByRole("textbox");

    const beam = container.querySelector<HTMLElement>(
      '[data-slot="border-beam"]'
    );

    expect(beam?.dataset.effect).toBe("sweep");
    expect(beam?.dataset.playback).toBe("once");
    paste(surface, "Hello");
    expect(container.querySelector('[data-slot="border-beam"]')).toBe(beam);
  });

  it("mentions an uploaded image and anchors the gallery to its thumbnail", async () => {
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:photo",
      revokeObjectURL: vi.fn<typeof URL.revokeObjectURL>(),
    });

    const manager = createAttachmentManager({
      scope: "pictures",
      upload: async (file) => await Promise.resolve(file.name),
    });

    render(
      <SharedComposer.Root
        scopeKey={manager.scope}
        label="Draft"
        attachments={manager}
        target="page"
        onSubmit={({ operationId }) => ({ kind: "accepted", operationId })}
      >
        <SharedComposer.Frame>
          <SharedComposer.Attachments manager={manager} />
          <SharedComposer.Input />
          <SharedComposer.Suggestions />
        </SharedComposer.Frame>
      </SharedComposer.Root>
    );

    const surface = await screen.findByRole("textbox");
    fireEvent.drop(document.body, {
      dataTransfer: {
        types: ["Files"],
        items: [],
        files: [new File(["x"], "photo.png", { type: "image/png" })],
      },
    });

    const trigger = await screen.findByRole("button", {
      name: "Preview photo.png",
    });

    expect(
      trigger.closest<HTMLElement>('[data-slot="attachment"]')?.dataset
        .orientation
    ).toBe("vertical");
    expect(
      trigger.querySelector('[data-variant="image"] img')?.getAttribute("src")
    ).toBe("blob:photo");
    expect(screen.queryByText("photo.png")).toBeNull();
    fireEvent.click(trigger);

    const viewer = await screen.findByRole("dialog", {
      name: "Referenced images",
    });

    fireEvent.keyDown(viewer, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    surface.focus();
    paste(surface, "@");
    await screen.findByRole("option", { name: /photo.png/u });
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(surface.textContent).toContain("@photo.png");
    });

    fireEvent.click(screen.getByRole("button", { name: "Remove photo.png" }));
    await waitFor(() => {
      expect(surface.textContent?.trim()).toBe("");
    });
  });

  it("combines picker and page drops in one attachment-only draft", async () => {
    const manager = createAttachmentManager({
      scope: "test",
      upload: async (file) => await Promise.resolve(file.name),
    });

    const accepted = vi.fn<(labels: string[]) => void>();
    render(
      <SharedComposer.Root
        scopeKey={manager.scope}
        label="Draft"
        attachments={manager}
        target="page"
        allowAttachmentsOnly
        onSubmit={({ operationId, snapshot }) => {
          accepted(
            readEditorAttachments(snapshot.document).map((file) => file.label)
          );

          return { kind: "accepted", operationId };
        }}
      >
        <SharedComposer.Frame>
          <SharedComposer.Attachments manager={manager} />
          <SharedComposer.Input />
          <SharedComposer.Toolbar>
            <SharedComposer.Attach />
            <SharedComposer.Submit />
          </SharedComposer.Toolbar>
          <SharedComposer.DropOverlay />
        </SharedComposer.Frame>
      </SharedComposer.Root>
    );
    await screen.findByRole("textbox", { name: "Draft" });
    const send = screen.getByRole("button", { name: "Send" });
    expect(send.hasAttribute("disabled")).toBeTruthy();
    const trigger = screen.getByRole("button", { name: "Attach" });
    const zone = trigger.closest<HTMLElement>('[data-slot="dropzone"]');
    const picker = zone?.querySelector("input[type=file]");

    if (!(picker instanceof HTMLInputElement)) {
      throw new TypeError("Missing file picker");
    }

    const open = vi.spyOn(picker, "click");
    fireEvent.click(trigger);
    expect(open).toHaveBeenCalledOnce();
    fireEvent.change(picker, {
      target: { files: [new File(["notes"], "notes.txt")] },
    });
    fireEvent.dragOver(document.body, {
      dataTransfer: { types: ["Files"], items: [], files: [] },
    });
    expect(zone?.dataset.dragging).toBeDefined();
    fireEvent.drop(document.body, {
      dataTransfer: {
        types: ["Files"],
        items: [],
        files: [new File(["draft"], "report.md")],
      },
    });
    expect(zone?.dataset.dragging).toBeUndefined();
    await waitFor(() => {
      expect(send.hasAttribute("disabled")).toBeFalsy();
    });
    fireEvent.click(send);
    await waitFor(() => {
      expect(accepted).toHaveBeenCalledExactlyOnceWith([
        "notes.txt",
        "report.md",
      ]);
    });
    await waitFor(() => {
      expect(manager.attachments()).toHaveLength(0);
    });
    expect(screen.queryByText("report.md")).toBeNull();
  });

  it("sends a selected attachment mention with its text context once", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox");
    const file = new File(["Hello"], "notes.md");
    Object.defineProperty(file, "text", {
      value: vi.fn<File["text"]>().mockResolvedValue("Hello"),
    });
    fireEvent.drop(document.body, {
      dataTransfer: { types: ["Files"], items: [], files: [file] },
    });
    await screen.findByText("notes.md");
    surface.focus();
    paste(surface, "@not");
    await screen.findByRole("option", { name: "notes.md" });
    fireEvent.keyDown(surface, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
        "@notes.md\n\n> notes.md\n>\n> Hello"
      );
    });
  });

  it("previews and sends only accepted page drops with the prompt", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox");
    paste(surface, "Review");
    const file = new File(["Hello"], "notes.md");
    Object.defineProperty(file, "text", {
      value: vi.fn<File["text"]>().mockResolvedValue("Hello"),
    });
    fireEvent.drop(document.body, {
      dataTransfer: {
        types: ["Files"],
        items: [],
        files: [file, new File(["x"], "photo.png")],
      },
    });
    await screen.findByText(/Not added: photo.png/u);

    const preview = await screen.findByRole("button", {
      name: "Preview message",
    });

    await waitFor(() => {
      expect(preview.hasAttribute("disabled")).toBeFalsy();
    });
    fireEvent.click(preview);
    const message = "Review\n\n> notes.md\n>\n> Hello";
    expect(screen.getByLabelText("Message preview")).toHaveProperty(
      "value",
      message
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(message);
    });
    await waitFor(() => {
      expect(screen.queryByText("notes.md")).toBeNull();
    });
  });

  it("blocks submission while a file is being read and allows removal", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    render(<Composer onSubmit={onSubmit} />);
    const surface = await screen.findByRole("textbox");
    paste(surface, "Review");
    const file = new File(["x"], "notes.txt");
    Object.defineProperty(file, "text", {
      value: vi.fn<File["text"]>().mockResolvedValue(""),
    });
    fireEvent.paste(surface, {
      clipboardData: { files: [file], types: ["Files"], getData: () => "" },
    });
    fireEvent.keyDown(surface, { key: "Enter" });

    const remove = await screen.findByRole("button", {
      name: "Remove notes.txt",
    });

    await screen.findByRole("button", { name: "Retry notes.txt" });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(remove);
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("Review");
    });
  });

  it("routes a snapshot only to the designated prompt and keeps later quote edits", async () => {
    const other = vi.fn<(prompt: string) => void>();

    const onSubmit = vi.fn<(prompt: string) => void>(() => {
      fireEvent.change(screen.getByLabelText("Quoted text"), {
        target: { value: "A later quote" },
      });
    });

    const { prompt } = await attachSelection(onSubmit, other);
    paste(prompt, "Describe");
    fireEvent.keyDown(prompt, { key: "Enter" });
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        "Describe\n\n> Scratchpad\n>\n> Only this"
      );
    });
    expect(other).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Quoted text")).toHaveProperty(
      "value",
      "A later quote"
    );
    expect(prompt.textContent).toBe("Describe");
  });

  it("keeps context on rejection and lets the user retry without it", async () => {
    const onSubmit = vi
      .fn<(prompt: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);

    const { prompt, page, quote } = await attachSelection(onSubmit);
    paste(page, "Other notes");
    expect(quote).toHaveProperty("value", "Only this");
    paste(prompt, "Why?");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(/Send unconfirmed/u);
    expect(screen.getByLabelText("Quoted text")).toHaveProperty(
      "value",
      "Only this"
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove quote" }));
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenLastCalledWith("Why?");
    });
  });

  it("sends only the edited scratchpad selection and a separately validated prompt", async () => {
    const onSubmit = vi.fn<(prompt: string) => void>();
    const { quote, page, prompt } = await attachSelection(onSubmit);
    expect(quote).toHaveProperty("value", "Only this");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText("Write a prompt for the agent.");
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.change(quote, { target: { value: "Edited\nsecond" } });
    paste(prompt, "Explain");
    fireEvent.click(screen.getByRole("button", { name: "Preview message" }));
    const message = "Explain\n\n> Scratchpad\n>\n> Edited\n> second";
    expect(screen.getByLabelText("Message preview")).toHaveProperty(
      "value",
      message
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(message);
    });
    expect(page.textContent).toBe("Only this stays private");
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
