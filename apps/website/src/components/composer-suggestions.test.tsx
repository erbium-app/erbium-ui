// @vitest-environment jsdom
import {
  useComposerActions,
  useComposerAttachments,
} from "@erbium-ui/react/composer";
import {
  FollowUps,
  Suggestions,
} from "@erbium/showcase/composer-examples/suggestions";
import { Composer } from "@erbium/ui/blocks/composer";
import { Button } from "@erbium/ui/components/button";
import { useEditorInstance } from "@erbium/ui/editor/editor";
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

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const send = vi.fn<() => void>();

const Undo = () => {
  const editor = useEditorInstance();

  return (
    <Button
      type="button"
      onClick={() => {
        editor?.commands.undo();
      }}
    >
      Undo
    </Button>
  );
};

const Files = () => {
  const { insertReference } = useComposerActions();
  const { attachments } = useComposerAttachments();

  return (
    <>
      <Button
        type="button"
        onClick={() => {
          insertReference({
            id: "one",
            kind: "image",
            scope: "chat",
            label: "Photo",
          });
        }}
      >
        Attach
      </Button>
      <output aria-label="Files">{attachments.length}</output>
    </>
  );
};

const example = (prompts: readonly string[]) => (
  <div dir="rtl">
    <Composer.Root scopeKey="suggestions" label="Prompt" onSubmit={send}>
      <Composer.Frame>
        <Composer.Input />
      </Composer.Frame>
      <Suggestions prompts={prompts} />
      <FollowUps prompts={["Next"]} />
      <Undo />
      <Files />
    </Composer.Root>
  </div>
);

describe("composer suggestions", () => {
  beforeEach(() => {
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
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
    vi.unstubAllGlobals();
    send.mockClear();
  });

  it("inserts a suggestion as literal text and keeps other options available", async () => {
    render(example(["<b>First</b>", "Other"]));
    const input = await screen.findByRole("textbox");
    click("<b>First</b>");

    expect(input.textContent).toBe("<b>First</b>");
    expect(document.activeElement).toBe(input);
    expect(screen.getByRole("button", { name: "Other" })).not.toBeNull();

    click("Undo");

    expect(input.textContent).toBe("");
    expect(send).not.toHaveBeenCalled();
  });

  it.each(["Append", "Replace", "Cancel"] as const)(
    "asks before changing an existing draft with %s",
    async (action) => {
      render(example(["First"]));
      const input = await screen.findByRole("textbox");
      click("First");
      click("Next");
      await screen.findByRole("dialog");

      expect(input.textContent).toBe("First");

      click(action);
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).toBeNull();
      });

      expect(input.textContent).toBe(
        { Append: "FirstNext", Replace: "Next", Cancel: "First" }[action]
      );

      await waitFor(() => {
        expect(document.activeElement).toBe(input);
      });

      click("Undo");

      expect(input.textContent).toBe(action === "Cancel" ? "" : "First");

      expect(send).not.toHaveBeenCalled();
    }
  );

  it("retains attached resources when replacing the wording", async () => {
    render(example(["First"]));
    await screen.findByRole("textbox");
    click("First");
    click("Attach");

    expect(screen.getByLabelText("Files").textContent).toBe("1");

    click("Next");
    await screen.findByRole("dialog");
    click("Replace");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(screen.getByLabelText("Files").textContent).toBe("1");
    expect(screen.getByRole("textbox").textContent).toContain("Next");
  });

  it("leaves no row for an empty list", async () => {
    render(example([]));
    await screen.findByRole("textbox");

    expect(
      screen.queryByRole("group", { name: "Suggested prompts" })
    ).toBeNull();
  });
});
