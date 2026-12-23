import { Menu } from "@base-ui/react/menu";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useRef, useState } from "react";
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

const FilterMenu = () => {
  const { active, view } = useSelectionPopover();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("");

  if (!active || view !== "filter") {
    return null;
  }

  return (
    <Menu.FilterProvider
      autoHighlight="always"
      value={query}
      onValueChange={setQuery}
    >
      <SelectionPopover.MenuView value="filter">
        <Menu.Portal>
          <SelectionPopover.MenuPositioner>
            <Menu.Popup finalFocus={false}>
              <SelectionPopover.MenuInput
                aria-label="Filter actions"
                onSubmitValue={setChosen}
              />
              <Menu.List>
                {(chosen
                  ? ["Accept", "Discard"]
                  : ["Improve", "Make longer", "Make shorter"]
                ).map((label) => (
                  <Menu.Item
                    key={label}
                    label={label}
                    onClick={() => {
                      setChosen(label);
                      setQuery("");
                    }}
                  >
                    {label}
                  </Menu.Item>
                ))}
                {!chosen && (
                  <Menu.SubmenuRoot>
                    <Menu.SubmenuTrigger label="Change tone">
                      Change tone
                    </Menu.SubmenuTrigger>
                    <Menu.Portal>
                      <Menu.Positioner>
                        <Menu.Popup>
                          <Menu.Item>Friendly</Menu.Item>
                        </Menu.Popup>
                      </Menu.Positioner>
                    </Menu.Portal>
                  </Menu.SubmenuRoot>
                )}
              </Menu.List>
              <output>{chosen}</output>
            </Menu.Popup>
          </SelectionPopover.MenuPositioner>
        </Menu.Portal>
      </SelectionPopover.MenuView>
    </Menu.FilterProvider>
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
                <SelectionPopover.Trigger view="filter">
                  Filter
                </SelectionPopover.Trigger>
                <SelectionPopover.Trigger view="ask">
                  Ask
                </SelectionPopover.Trigger>
              </SelectionPopover.Popup>
            </SelectionPopover.Positioner>
          </SelectionPopover.Portal>
        </SelectionPopover.View>
        <FilterMenu />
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

const openFilter = async () => {
  render(<Transcript />);
  selectText(screen.getByTestId("reply"), 4, 10);
  fireEvent.click(screen.getByRole("button", { name: "Filter" }));

  return await screen.findByRole("searchbox");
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

  it("keeps the input focused while filtering and navigating successive action lists", async () => {
    const input = await openFilter();

    const highlighted = () =>
      screen
        .queryAllByRole("menuitem")
        .find((item) => item.id === input.getAttribute("aria-activedescendant"))
        ?.textContent;

    await waitFor(() => {
      expect(document.activeElement).toBe(input);
      expect(highlighted()).toBe("Improve");
    });
    fireEvent.change(input, { target: { value: "make" } });
    await waitFor(() => {
      expect(highlighted()).toBe("Make longer");
    });

    expect(screen.queryByText("Improve")).toBeNull();

    fireEvent.keyDown(input, { key: "ArrowDown" });

    expect(highlighted()).toBe("Make shorter");

    fireEvent.keyDown(input, { key: "ArrowUp" });

    expect(highlighted()).toBe("Make longer");

    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(highlighted()).toBe("Accept");
    });

    expect(screen.getByRole("status").textContent).toBe("Make longer");
    expect(document.activeElement).toBe(input);
  });

  it("enters a filtered submenu and returns to the prompt on Escape", async () => {
    const input = await openFilter();

    fireEvent.change(input, { target: { value: "tone" } });
    await waitFor(() => {
      expect(input.getAttribute("aria-activedescendant")).toBe(
        screen.getByRole("menuitem", { name: "Change tone" }).id
      );
    });
    fireEvent.keyDown(input, { key: "ArrowRight" });
    const item = await screen.findByRole("menuitem", { name: "Friendly" });

    await waitFor(() => {
      expect(document.activeElement).toBe(item);
    });
    fireEvent.keyDown(item, { key: "Escape" });
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
    });

    expect(screen.queryByText("Friendly")).toBeNull();
  });

  it("submits an unmatched prompt only after composition and restores the toolbar on Escape", async () => {
    const input = await openFilter();

    fireEvent.change(input, { target: { value: "Rewrite in French" } });
    await waitFor(() => {
      expect(input.hasAttribute("aria-activedescendant")).toBeFalsy();
    });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });

    expect(screen.getByRole("status").textContent).toBe("");

    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByRole("status").textContent).toBe("Rewrite in French");

    fireEvent.keyDown(input, { key: "Escape" });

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
