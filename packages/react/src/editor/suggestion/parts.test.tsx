import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Editor, EditorSuggestionMenu as Menu } from "#editor/index";
import type {
  EditorSuggestionSources,
  EditorSuggestionItem,
  EditorSuggestionQuery,
} from "#editor/index";
import { createComposerExtensions } from "#editor/presets/composer";

const deferred = <T,>() => {
  let finish!: (value: T) => void;

  // oxlint-disable-next-line promise/avoid-new -- the tests control response order and ES2023 lacks Promise.withResolvers.
  const promise = new Promise<T>((resolve) => {
    finish = resolve;
  });

  return { promise, resolve: finish };
};

describe("editor suggestions", () => {
  const send = vi.fn<(editor: TiptapEditor) => void>();
  let editor: TiptapEditor;

  beforeEach(() => {
    send.mockClear();
    editor = new TiptapEditor({
      extensions: createComposerExtensions({ onSubmit: send }),
    });
  });

  afterEach(() => {
    editor.destroy();
  });

  const fixture = (sources: EditorSuggestionSources, scopeKey = "one") => (
    <Editor.Root editor={editor}>
      <Editor.Content />
      <Menu.Root scopeKey={scopeKey} sources={sources}>
        <Menu.Popup>
          <Menu.List aria-label="Suggestions" />
          <Menu.Status>{(status) => status}</Menu.Status>
        </Menu.Popup>
      </Menu.Root>
    </Editor.Root>
  );

  const type = (text: string) => {
    act(() => {
      editor.view.dom.focus();
      editor.commands.insertContent(text);
    });
  };

  const key = (name: string) =>
    fireEvent.keyDown(editor.view.dom, { key: name });

  it.each(["/", "@"] as const)(
    "portals %s outside the scrollable editor and cleans up on dismissal",
    async (trigger) => {
      const { container } = render(
        <div dir="rtl" lang="fa">
          {fixture({
            [trigger]: { items: [{ id: "one", label: "One", text: "first" }] },
          })}
        </div>
      );

      type(trigger);
      const list = await screen.findByRole("listbox");

      expect(container.contains(list)).toBeFalsy();
      expect(list.closest("[dir]")?.getAttribute("dir")).toBe("rtl");
      expect(list.closest("[lang]")?.getAttribute("lang")).toBe("fa");
      expect(document.activeElement).toBe(editor.view.dom);

      key("Escape");
      await waitFor(() => {
        expect(list.isConnected).toBeFalsy();
      });
    }
  );

  it("keeps suggestions in the owning overlay outside its clipped panel", async () => {
    render(
      <div data-base-ui-portal="" data-testid="portal">
        <div data-testid="panel">
          {fixture({
            "/": { items: [{ id: "one", label: "One", text: "first" }] },
          })}
        </div>
      </div>
    );
    type("/");
    const list = await screen.findByRole("listbox");

    expect(screen.getByTestId("portal").contains(list)).toBeTruthy();
    expect(screen.getByTestId("panel").contains(list)).toBeFalsy();
  });

  it("follows the editor into the overlay it moves to after mounting", async () => {
    render(
      fixture({ "/": { items: [{ id: "one", label: "One", text: "first" }] } })
    );
    // As when a composer moves under an open lightbox: the same editor, in another layer.
    const overlay = document.createElement("div");
    overlay.dataset.baseUiPortal = "";
    overlay.append(editor.view.dom);
    document.body.append(overlay);

    try {
      type("/");
      const list = await screen.findByRole("listbox");

      expect(overlay.contains(list)).toBeTruthy();
    } finally {
      overlay.remove();
    }
  });

  it("uses Base UI filtering, skips disabled rows and sends only on the next Enter", async () => {
    render(
      fixture({
        "@": {
          items: [
            { id: "1", label: "Café", text: "first" },
            { id: "2", label: "Café", text: "blocked", disabled: true },
            { id: "3", label: "Café", text: "<strong>last</strong>" },
          ],
        },
      })
    );
    type("@cafe");

    await expect(screen.findAllByRole("option")).resolves.toHaveLength(3);

    key("ArrowDown");
    key("Enter");

    expect(editor.getText()).toBe("<strong>last</strong>");
    expect(editor.getHTML()).not.toContain("<strong>");
    expect(send).not.toHaveBeenCalled();

    key("Enter");

    expect(send).toHaveBeenCalledOnce();
  });

  it("groups matching local and remote items and selects with Tab", async () => {
    render(
      fixture({
        "@": {
          providers: [
            {
              id: "local",
              label: "Attachments",
              items: [{ id: "1", label: "Test", text: "local" }],
            },
            {
              id: "remote",
              label: "Files",
              load: () => [{ id: "1", label: "Test file", text: "remote" }],
            },
          ],
        },
      })
    );
    type("@test");

    await expect(screen.findAllByRole("option")).resolves.toHaveLength(2);

    key("ArrowDown");
    key("Tab");

    expect(editor.getText()).toBe("remote");
    expect(send).not.toHaveBeenCalled();
  });

  it("keeps a path in the mention query and discards stale results", async () => {
    const old = deferred<EditorSuggestionItem[]>();

    const load = vi.fn<
      (request: EditorSuggestionQuery) => Promise<EditorSuggestionItem[]>
    >(async ({ query }) =>
      query === "src"
        ? await old.promise
        : [{ id: "file", label: "File", text: "selected" }]
    );

    render(fixture({ "@": { load }, "/": { items: [] } }));
    type("@src");
    await screen.findByText("loading");
    key("Enter");

    expect(send).not.toHaveBeenCalled();

    type("/editor");
    await screen.findByRole("option", { name: "File" });

    expect(load.mock.calls[0]?.[0].signal.aborted).toBeTruthy();
    expect(load.mock.calls[1]?.[0].query).toBe("src/editor");

    await act(async () => {
      old.resolve([{ id: "old", label: "stale", text: "wrong" }]);
      await old.promise;
    });
    key("Enter");

    expect(editor.getText()).toBe("selected");
  });

  it("aborts pending work on a scope switch", async () => {
    const pending = deferred<EditorSuggestionItem[]>();

    const load = vi.fn<
      (request: EditorSuggestionQuery) => Promise<EditorSuggestionItem[]>
    >(async () => await pending.promise);

    const sources = { "@": { load } };
    const { rerender } = render(fixture(sources));
    type("@a");
    await screen.findByText("loading");
    rerender(fixture(sources, "two"));

    expect(load.mock.calls[0]?.[0].signal.aborted).toBeTruthy();

    await act(async () => {
      pending.resolve([{ id: "a", label: "Old", text: "old" }]);
      await pending.promise;
    });

    expect(screen.queryByRole("option")).toBeNull();
    expect(editor.getText()).toBe("@a");
  });

  it("closes on read-only transition and leaves the trigger intact", async () => {
    render(
      fixture({ "@": { items: [{ id: "id", label: "One", text: "@One" }] } })
    );
    type("@o");
    await screen.findByRole("option");
    act(() => {
      editor.setEditable(false);
    });

    expect(screen.queryByRole("option")).toBeNull();
    expect(editor.getText()).toBe("@o");
  });

  it.each([
    "name@example.com",
    "https://example.com/a",
    "\\@escaped",
    "/project/path",
  ])("leaves %s literal", (value) => {
    const load = vi.fn<() => EditorSuggestionItem[]>().mockReturnValue([]);
    render(fixture({ "@": { load }, "/": { load } }));
    type(value);

    expect(load).not.toHaveBeenCalled();
    expect(editor.getText()).toBe(value);
  });

  it("holds Enter for empty and failed queries until Escape", async () => {
    const load = vi
      .fn<() => Promise<EditorSuggestionItem[]>>()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error("offline"));

    render(fixture({ "@": { load } }));
    type("@a");
    await screen.findByText("empty");
    key("Enter");
    type("b");
    await screen.findByText("error");
    key("Enter");

    expect(send).not.toHaveBeenCalled();

    key("Escape");
    key("Enter");

    expect(send).toHaveBeenCalledOnce();
    expect(editor.getText()).toBe("@ab");
  });

  it("never invokes a host action during preview or consumes a changed query", async () => {
    const answer = deferred<boolean>();

    const action = vi.fn<() => Promise<boolean>>(
      async () => await answer.promise
    );

    render(
      fixture({ "/": { items: [{ id: "open", label: "Open", action }] } })
    );
    type("/o");
    await screen.findByRole("option");

    expect(action).not.toHaveBeenCalled();

    key("Enter");
    key("Enter");

    expect(action).toHaveBeenCalledOnce();

    type("p");
    await act(async () => {
      answer.resolve(true);
      await answer.promise;
    });

    expect(editor.getText()).toBe("/op");
    expect(send).not.toHaveBeenCalled();
  });

  it("keeps declined actions and consumes accepted triggers exactly once", async () => {
    const action = vi
      .fn<() => boolean>()
      .mockReturnValueOnce(false)
      .mockReturnValue(true);

    render(
      fixture({ "/": { items: [{ id: "open", label: "Open", action }] } })
    );
    type("/open");
    await screen.findByRole("option");
    key("Enter");
    await screen.findByText("ready");

    expect(editor.getText()).toBe("/open");

    key("Enter");
    await waitFor(() => {
      expect(editor.getText()).toBe("");
    });

    expect(action).toHaveBeenCalledTimes(2);
  });
});
