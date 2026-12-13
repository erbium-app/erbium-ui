import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import {
  SelectionPopover,
  useDomSelectionSource,
  useSelectionPopover,
} from "./index";

const PanelActions = () => {
  const { back, dismiss } = useSelectionPopover();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          back();
        }}
      >
        Back
      </button>
      <button
        type="button"
        onClick={() => {
          dismiss();
        }}
      >
        Dismiss
      </button>
    </>
  );
};

const Transcript = ({ cancelBack = false }: { cancelBack?: boolean }) => {
  const container = useRef<HTMLDivElement>(null);
  const source = useDomSelectionSource(container);

  return (
    <div>
      <div ref={container}>
        <p data-selection-block="" data-testid="reply">
          The answer is forty two.
        </p>
      </div>
      <p data-testid="outside">Outside text</p>
      <SelectionPopover.Root
        source={source}
        onViewChange={(view, details) => {
          if (cancelBack && view === "toolbar") {
            details.cancel();
          }
        }}
      >
        <SelectionPopover.View value="toolbar">
          <SelectionPopover.Portal>
            <SelectionPopover.Positioner>
              <SelectionPopover.Popup aria-label="Selection actions">
                <SelectionPopover.Trigger view="ask">
                  Ask
                </SelectionPopover.Trigger>
              </SelectionPopover.Popup>
            </SelectionPopover.Positioner>
          </SelectionPopover.Portal>
        </SelectionPopover.View>
        <SelectionPopover.View value="ask">
          <SelectionPopover.Portal>
            <SelectionPopover.Positioner anchor="block" side="bottom">
              <SelectionPopover.Popup aria-label="Ask">
                <input aria-label="Prompt" />
                <PanelActions />
              </SelectionPopover.Popup>
            </SelectionPopover.Positioner>
          </SelectionPopover.Portal>
        </SelectionPopover.View>
      </SelectionPopover.Root>
    </div>
  );
};

const selectText = (element: HTMLElement, start: number, end: number) => {
  const text = element.firstChild;

  if (!text) {
    throw new Error("The element has no text.");
  }

  const range = document.createRange();

  range.setStart(text, start);
  range.setEnd(text, end);

  act(() => {
    const selection = document.getSelection();

    selection?.removeAllRanges();
    selection?.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
};

// Selects all of an element's text the way a triple click does: up to the start of the next block.
const selectUpTo = (element: HTMLElement, next: HTMLElement) => {
  const text = element.firstChild;

  if (!text) {
    throw new Error("The element has no text.");
  }

  const range = document.createRange();

  range.setStart(text, 0);
  range.setEnd(next, 0);

  act(() => {
    const selection = document.getSelection();

    selection?.removeAllRanges();
    selection?.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
};

const clearSelection = () => {
  act(() => {
    document.getSelection()?.removeAllRanges();
    document.dispatchEvent(new Event("selectionchange"));
  });
};

const actions = () =>
  screen.queryByRole("dialog", { name: "Selection actions" });

const BlockProbe = () => {
  const { anchors } = useSelectionPopover();
  const block = anchors?.block;

  return (
    <output data-testid="block">
      {block instanceof HTMLElement ? block.dataset.testid : "none"}
    </output>
  );
};

const ProbeTranscript = () => {
  const container = useRef<HTMLDivElement>(null);
  const source = useDomSelectionSource(container);

  return (
    <div ref={container}>
      <p data-selection-block="" data-testid="reply">
        The answer is forty two.
      </p>
      <p data-selection-block="" data-testid="next">
        The next reply.
      </p>
      <SelectionPopover.Root source={source}>
        <BlockProbe />
      </SelectionPopover.Root>
    </div>
  );
};

class TestHighlight {
  readonly ranges: Range[];

  constructor(...ranges: Range[]) {
    this.ranges = ranges;
  }
}

const stubHighlights = () => {
  const set = vi.fn<(name: string, highlight: TestHighlight) => void>();
  const remove = vi.fn<(name: string) => void>();

  vi.stubGlobal("CSS", { highlights: { set, delete: remove } });
  vi.stubGlobal("Highlight", TestHighlight);

  return { set, remove };
};

const openPanel = async (cancelBack = false) => {
  render(<Transcript cancelBack={cancelBack} />);
  selectText(screen.getByTestId("reply"), 4, 10);
  fireEvent.click(screen.getByRole("button", { name: "Ask" }));

  const prompt = await screen.findByRole("textbox", { name: "Prompt" });

  // Focus in the panel moves the page's selection; the held one stays.
  act(() => {
    prompt.focus();
    document.getSelection()?.removeAllRanges();
    document.dispatchEvent(new Event("selectionchange"));
  });

  return prompt;
};

describe("SelectionPopover with a DOM source", () => {
  afterEach(() => {
    document.getSelection()?.removeAllRanges();
    vi.unstubAllGlobals();
  });

  it("opens for text selected inside the container and closes when it collapses", () => {
    render(<Transcript />);

    selectText(screen.getByTestId("outside"), 0, 7);

    expect(actions()).toBeNull();

    selectText(screen.getByTestId("reply"), 4, 10);

    expect(actions()).not.toBeNull();

    clearSelection();

    expect(actions()).toBeNull();
  });

  it("keeps the portal beside the content out of its layout", () => {
    render(<Transcript />);

    selectText(screen.getByTestId("reply"), 4, 10);

    const portal = actions()?.closest<HTMLElement>("[data-base-ui-portal]");
    const content = screen.getByTestId("reply").parentElement;

    expect(portal?.parentElement).toBe(content?.parentElement);
    expect(portal?.style.display).toBe("contents");
  });

  it("opens for a paragraph selected up to the start of the next block", () => {
    render(<Transcript />);

    selectUpTo(screen.getByTestId("reply"), screen.getByTestId("outside"));

    expect(actions()).not.toBeNull();
  });

  it.each(["pointerUp", "pointerCancel"] as const)(
    "waits for %s before showing actions",
    (release) => {
      render(<Transcript />);

      const reply = screen.getByTestId("reply");

      fireEvent.pointerDown(reply, { button: 0 });
      selectText(reply, 4, 10);

      expect(actions()).toBeNull();

      fireEvent[release](document);

      expect(actions()).not.toBeNull();
    }
  );

  it("keeps focus in the content and the selection on a press", () => {
    render(<Transcript />);
    selectText(screen.getByTestId("reply"), 4, 10);

    const press = fireEvent.mouseDown(
      screen.getByRole("button", { name: "Ask" }),
      {
        button: 0,
      }
    );

    expect(press).toBeFalsy();
  });

  it("hides on Escape until the selection changes", () => {
    render(<Transcript />);

    const reply = screen.getByTestId("reply");

    selectText(reply, 4, 10);
    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(actions()).toBeNull();

    selectText(reply, 4, 10);

    expect(actions()).toBeNull();

    selectText(reply, 4, 12);

    expect(actions()).not.toBeNull();
  });

  it("holds and paints the selection while a panel has focus", async () => {
    const { set } = stubHighlights();
    const prompt = await openPanel();

    expect(actions()).toBeNull();
    expect(screen.getByRole("textbox", { name: "Prompt" })).toBe(prompt);
    expect(set).toHaveBeenCalledWith(
      "selection-popover",
      expect.any(TestHighlight)
    );
  });

  it("keeps the panel focused when returning is canceled", async () => {
    const prompt = await openPanel(true);

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.keyDown(prompt, { key: "Escape" });
    expect(document.activeElement).toBe(prompt);
    expect(document.getSelection()?.toString()).toBe("");
  });

  it("ends the session without reopening the toolbar on dismiss", async () => {
    const prompt = await openPanel();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await waitFor(() => {
      expect(prompt.isConnected).toBeFalsy();
    });
    expect(actions()).toBeNull();
  });

  it("restores the selection and the toolbar on Escape from a panel", async () => {
    const { remove } = stubHighlights();
    const prompt = await openPanel();

    fireEvent.keyDown(prompt, { key: "Escape" });

    await waitFor(() => {
      expect(actions()).not.toBeNull();
    });
    expect(remove).toHaveBeenCalledWith("selection-popover");
    expect(document.getSelection()?.toString()).toBe("answer");
  });

  it("anchors panels to the selection's block", async () => {
    render(<ProbeTranscript />);
    selectText(screen.getByTestId("reply"), 4, 10);

    await waitFor(() => {
      expect(screen.getByTestId("block").textContent).toBe("reply");
    });
  });

  it("anchors a paragraph selected up to the next block to that paragraph", async () => {
    render(<ProbeTranscript />);

    selectUpTo(screen.getByTestId("reply"), screen.getByTestId("next"));

    await waitFor(() => {
      expect(screen.getByTestId("block").textContent).toBe("reply");
    });
  });
});
