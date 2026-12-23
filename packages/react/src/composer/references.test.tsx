import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { runEditorCommand, useEditorInstance } from "#editor/index";
import { insertEditorReference } from "#editor/reference/index";
import type { EditorReference } from "#editor/reference/index";

import {
  Composer,
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
} from "./index";
import type { ComposerDraft, ComposerMessage } from "./index";

const image = (id: string): EditorReference => ({
  id,
  kind: "image",
  label: `Image ${id}`,
  scope: "chat",
});

const first = image("1");
const second = image("2");

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const Controls = () => {
  const { attachments, attach, remove } = useComposerAttachments();
  const { quote, insertText } = useComposerActions();
  const editor = useEditorInstance();

  return (
    <>
      <Composer.Input />
      <output aria-label="Availability">{useComposerAvailability()}</output>
      <ul aria-label="Attachments">
        {attachments.map((reference) => (
          <li key={reference.id}>
            {reference.label}
            <button
              type="button"
              onClick={() => {
                remove(reference);
              }}
            >
              Remove {reference.label}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          attach(first);
        }}
      >
        Attach first
      </button>
      <button
        type="button"
        onClick={() => {
          attach(second);
        }}
      >
        Attach second
      </button>
      <button
        type="button"
        onClick={() => {
          runEditorCommand(editor, insertEditorReference(second));
        }}
      >
        Mention second
      </button>
      <button
        type="button"
        onClick={() => {
          quote("Line one\nLine two");
        }}
      >
        Quote
      </button>
      <button
        type="button"
        onClick={() => {
          insertText("Bluer");
        }}
      >
        Type
      </button>
      <Composer.Submit>Send</Composer.Submit>
    </>
  );
};

// The host passes what it shows, as a lightbox passes its open image.
const Host = ({
  onSubmit,
}: {
  onSubmit: (message: ComposerMessage) => void;
}) => {
  const [viewing, setViewing] = useState<EditorReference | null>(second);

  return (
    <Composer.Root
      label="Prompt"
      scopeKey="draft"
      context={[first, second]}
      attached={viewing ? [viewing] : []}
      onSubmit={onSubmit}
    >
      <Controls />
      <button
        type="button"
        onClick={() => {
          setViewing(first);
        }}
      >
        View first
      </button>
      <button
        type="button"
        onClick={() => {
          setViewing(second);
        }}
      >
        View second
      </button>
      <button
        type="button"
        onClick={() => {
          setViewing(null);
        }}
      >
        Close
      </button>
    </Composer.Root>
  );
};

const listed = () =>
  [...screen.getByRole("list", { name: "Attachments" }).children].map(
    (item) => item.firstChild?.textContent
  );

const availability = () =>
  screen.getByRole("status", { name: "Availability" }).textContent;

describe("composer host references", () => {
  it("follows what the host shows as a reference, and sends it without a result", async () => {
    const send = vi.fn<(message: ComposerMessage) => void>();
    render(<Host onSubmit={send} />);
    await screen.findByRole("textbox");

    expect(listed()).toStrictEqual(["Image 2"]);
    // Alone it does not make the draft sendable.
    expect(availability()).toBe("empty");

    click("View first");

    expect(listed()).toStrictEqual(["Image 1"]);

    click("Type");
    await waitFor(() => {
      expect(availability()).toBe("ready");
    });
    click("Send");

    await waitFor(() => {
      expect(send).toHaveBeenCalledOnce();
    });

    const [message] = send.mock.calls[0] ?? [];

    expect({
      attachments: message?.attachments,
      markdown: message?.markdown,
    }).toStrictEqual({
      attachments: [{ ...first, result: null }],
      markdown: "@Image 1 Bluer",
    });

    // Gone once the host stops passing it.
    click("Close");
    await waitFor(() => {
      expect(listed()).toStrictEqual([]);
    });
  });

  it("keeps a deleted host reference out until the host passes another", async () => {
    render(<Host onSubmit={vi.fn<() => void>()} />);
    await screen.findByRole("textbox");

    click("Remove Image 2");

    expect(listed()).toStrictEqual([]);

    click("View first");

    expect(listed()).toStrictEqual(["Image 1"]);
  });

  it("attaches a host reference once, at the caret, and keeps it after the host lets go", async () => {
    render(<Host onSubmit={vi.fn<() => void>()} />);
    await screen.findByRole("textbox");

    click("Close");
    click("Attach first");
    click("Attach first");

    await waitFor(() => {
      expect(listed()).toStrictEqual(["Image 1"]);
    });

    // Attached by the reader, it counts as a mention would.
    expect(availability()).toBe("ready");

    click("View first");
    click("Close");

    expect(listed()).toStrictEqual(["Image 1"]);
  });

  it("never shows a resource twice, whoever put it in the draft", async () => {
    render(<Host onSubmit={vi.fn<() => void>()} />);
    const input = await screen.findByRole("textbox");

    // The reader mentions the image the host shows: their mention stands for it.
    click("Mention second");
    await waitFor(() => {
      expect(input.textContent?.match(/Image 2/gu)).toHaveLength(1);
    });

    expect(availability()).toBe("ready");

    // Shown again by the host, an image the draft already holds is not added.
    click("View first");
    click("View second");
    await waitFor(() => {
      expect(listed()).toStrictEqual(["Image 2"]);
    });

    expect(input.textContent?.match(/Image 2/gu)).toHaveLength(1);

    // Still the reader's, it stays when the host lets go.
    click("Close");

    expect(listed()).toStrictEqual(["Image 2"]);
  });

  it("attaches the image the host shows for good, where it stands", async () => {
    render(<Host onSubmit={vi.fn<() => void>()} />);
    const input = await screen.findByRole("textbox");

    click("Attach second");
    await waitFor(() => {
      expect(availability()).toBe("ready");
    });
    click("Close");

    expect(input.textContent?.match(/Image 2/gu)).toHaveLength(1);
    expect(listed()).toStrictEqual(["Image 2"]);
  });

  it("quotes text at the end of the draft, with the caret below it", async () => {
    const send = vi.fn<(message: ComposerMessage) => void>();
    render(<Host onSubmit={send} />);
    await screen.findByRole("textbox");

    click("Close");
    click("Quote");
    click("Type");
    await waitFor(() => {
      expect(availability()).toBe("ready");
    });
    click("Send");

    await waitFor(() => {
      expect(send).toHaveBeenCalledOnce();
    });

    expect(send.mock.calls[0]?.[0].markdown).toBe(
      "> Line one\n>\n> Line two\n\nBluer"
    );
  });

  it("swaps the reference in place as the host pages, and Undo never brings one back", async () => {
    const send = vi.fn<(message: ComposerMessage) => void>();
    render(<Host onSubmit={send} />);
    const input = await screen.findByRole("textbox");

    click("Type");
    click("View first");
    await waitFor(() => {
      expect(input.textContent).toBe("@Image 1 Bluer");
    });

    fireEvent.keyDown(input, { key: "z", ctrlKey: true });
    fireEvent.keyDown(input, { key: "z", metaKey: true });

    expect(input.textContent).not.toContain("Image 2");
  });

  it("leaves the host's reference out of a stored draft", async () => {
    const drafts = vi.fn<(draft: ComposerDraft | null) => void>();

    render(
      <Composer.Root
        label="Prompt"
        scopeKey="draft"
        attached={[second]}
        onDraftChange={drafts}
        onSubmit={vi.fn<() => void>()}
      >
        <Controls />
      </Composer.Root>
    );
    await screen.findByRole("textbox");
    await waitFor(() => {
      expect(listed()).toStrictEqual(["Image 2"]);
    });

    // Following the host is no edit, so nothing is stored for it.
    expect(drafts).not.toHaveBeenCalled();

    click("Type");
    await waitFor(() => {
      expect(drafts.mock.lastCall?.[0]?.document).toStrictEqual({
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Bluer" }] },
        ],
      });
    });
  });
});
