import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useEditorInstance } from "#editor/context";

import {
  Composer,
  createComposerDraft,
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
} from "./index";
import type {
  ComposerDraft,
  ComposerReceipt,
  ComposerRootProps,
} from "./index";

const paragraph = (text: string) =>
  createComposerDraft({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  });

const Controls = () => {
  const editor = useEditorInstance();
  const { submit } = useComposerActions();

  return (
    <>
      <Composer.Input />
      <output>{useComposerAvailability()}</output>
      <button
        type="button"
        onClick={() => {
          editor?.commands.insertContent("x");
        }}
      >
        Type
      </button>
      <button
        type="button"
        onClick={() => {
          editor?.commands.clearContent(true);
        }}
      >
        Empty
      </button>
      <button
        type="button"
        onClick={() => {
          editor?.commands.undo();
        }}
      >
        Undo
      </button>
      <button
        type="button"
        onClick={() => {
          submit();
        }}
      >
        Send
      </button>
    </>
  );
};

type DraftProps = Pick<
  ComposerRootProps,
  "restoreDraft" | "onDraftChange" | "scopeKey"
> & {
  receipt?: ComposerReceipt["kind"];
};

const Fixture = ({ receipt = "accepted", ...props }: DraftProps) => (
  <Composer.Root
    {...props}
    label="Prompt"
    delivery={{
      submit: ({ operationId }) =>
        receipt === "rejected"
          ? { kind: "rejected", reason: "offline", operationId }
          : { kind: receipt, operationId },
    }}
  >
    <Controls />
  </Composer.Root>
);

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const textbox = async () => {
  const element = await screen.findByRole("textbox");

  return element.textContent;
};

describe("composer drafts", () => {
  it("restores after mount, outside Undo, without reporting the restore", async () => {
    const onDraftChange = vi.fn<(draft: ComposerDraft | null) => void>();
    render(
      <Fixture
        scopeKey="A"
        restoreDraft={() => paragraph("kept")}
        onDraftChange={onDraftChange}
      />
    );

    await waitFor(async () => {
      await expect(textbox()).resolves.toBe("kept");
    });

    expect(onDraftChange).not.toHaveBeenCalled();

    click("Type");

    expect(onDraftChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ version: 1 })
    );
    expect(
      onDraftChange.mock.lastCall?.[0]?.document.content?.[0]?.content?.[0]
    ).toMatchObject({ text: "keptx" });

    click("Undo");
    click("Undo");

    await expect(textbox()).resolves.toBe("kept");
  });

  it("restores each scope's own draft across A to B to A", async () => {
    const drafts = new Map([
      ["A", paragraph("first")],
      ["B", paragraph("second")],
    ]);

    const restore = vi.fn<(scope: string) => ComposerDraft | null>(
      (scope: string) => drafts.get(scope) ?? null
    );

    const view = (scopeKey: string) => (
      <Fixture scopeKey={scopeKey} restoreDraft={() => restore(scopeKey)} />
    );

    const { rerender } = render(view("A"));
    await waitFor(async () => {
      await expect(textbox()).resolves.toBe("first");
    });
    rerender(view("B"));
    await waitFor(async () => {
      await expect(textbox()).resolves.toBe("second");
    });
    rerender(view("A"));
    await waitFor(async () => {
      await expect(textbox()).resolves.toBe("first");
    });

    expect(restore.mock.calls.map(([scope]) => scope)).toStrictEqual([
      "A",
      "B",
      "A",
    ]);
  });

  it("does not overwrite what the reader typed before a slow restore", async () => {
    let resolve!: (draft: ComposerDraft) => void;

    // oxlint-disable-next-line promise/avoid-new -- the test controls when storage answers.
    const stored = new Promise<ComposerDraft>((_resolve) => {
      resolve = _resolve;
    });

    render(<Fixture scopeKey="A" restoreDraft={async () => await stored} />);
    await screen.findByRole("textbox");
    click("Type");

    await act(async () => {
      resolve(paragraph("stale"));
      await stored;
    });

    await expect(textbox()).resolves.toBe("x");
  });

  it("ignores a draft the schema cannot read, and storage that throws or rejects", async () => {
    const unknownNode = createComposerDraft({
      type: "doc",
      content: [{ type: "retired-node" }],
    });

    const { rerender } = render(
      <Fixture scopeKey="A" restoreDraft={() => unknownNode} />
    );

    await expect(textbox()).resolves.toBe("");

    rerender(
      <Fixture
        scopeKey="B"
        restoreDraft={() => {
          throw new Error("denied");
        }}
      />
    );

    await expect(textbox()).resolves.toBe("");

    rerender(
      <Fixture
        scopeKey="C"
        restoreDraft={async () => await Promise.reject(new Error("denied"))}
      />
    );

    await expect(textbox()).resolves.toBe("");

    click("Type");

    await expect(textbox()).resolves.toBe("x");
  });

  it("reports null after an accepted send and when emptied, but keeps a rejected draft", async () => {
    const onDraftChange = vi.fn<(draft: ComposerDraft | null) => void>();

    const { rerender } = render(
      <Fixture scopeKey="A" receipt="rejected" onDraftChange={onDraftChange} />
    );

    await screen.findByRole("textbox");
    click("Type");
    click("Send");
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("ready");
    });

    expect(onDraftChange).not.toHaveBeenCalledWith(null);
    await expect(textbox()).resolves.toBe("x");

    click("Empty");

    expect(onDraftChange).toHaveBeenLastCalledWith(null);

    rerender(
      <Fixture scopeKey="B" receipt="accepted" onDraftChange={onDraftChange} />
    );
    await screen.findByRole("textbox");
    click("Type");
    onDraftChange.mockClear();
    click("Send");
    await waitFor(async () => {
      await expect(textbox()).resolves.toBe("");
    });

    expect(onDraftChange.mock.calls).toStrictEqual([[null]]);
  });
});

const Files = () => {
  const { attachments } = useComposerAttachments();

  return (
    <>
      <Composer.Input />
      <output>{useComposerAvailability()}</output>
      <ul>
        {attachments.map((file) => (
          <li key={file.id}>{file.label}</li>
        ))}
      </ul>
    </>
  );
};

describe("restored attachments", () => {
  it("keeps a file whose upload is gone and blocks sending", async () => {
    const draft = createComposerDraft({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "reference",
              attrs: {
                scope: "A",
                id: "gone",
                kind: "file",
                label: "notes.txt",
              },
            },
            { type: "text", text: " hi" },
          ],
        },
      ],
    });

    render(
      <Composer.Root
        scopeKey="A"
        label="Prompt"
        attachments={{ upload: async () => await Promise.resolve("") }}
        restoreDraft={() => draft}
        onSubmit={() => {}}
      >
        <Files />
      </Composer.Root>
    );

    await expect(screen.findByText("notes.txt")).resolves.toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("missing-attachment");
  });
});
