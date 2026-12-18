import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import type { EditorReference } from "#editor/reference/index";

import {
  Composer,
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
} from "./index";
import type { ComposerMessage } from "./index";

const image = (id: string): EditorReference => ({
  id,
  kind: "image",
  label: `Image ${id}`,
  scope: "chat",
});

const first = image("1");
const second = image("2");
const stranger = image("unknown");

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const Controls = () => {
  const { attachments, attach, remove } = useComposerAttachments();
  const { quote, insertText } = useComposerActions();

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
          attach(stranger);
        }}
      >
        Attach stranger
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
  it("attaches what the host shows, follows it, and sends it without a result", async () => {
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
    expect(send.mock.calls[0]?.[0].attachments).toStrictEqual([
      { ...first, result: null },
    ]);

    // Gone once the host stops passing it.
    click("Close");
    expect(listed()).toStrictEqual([]);
  });

  it("hides a removed host reference until the host passes another", async () => {
    render(<Host onSubmit={vi.fn<() => void>()} />);
    await screen.findByRole("textbox");

    click("Remove Image 2");
    expect(listed()).toStrictEqual([]);

    click("View first");
    expect(listed()).toStrictEqual(["Image 1"]);
  });

  it("attaches a host reference from context once, and blocks one the host never listed", async () => {
    render(<Host onSubmit={vi.fn<() => void>()} />);
    await screen.findByRole("textbox");

    click("View first");
    click("Attach first");

    // Shown once, though the draft and the host both hold it.
    await waitFor(() => {
      expect(listed()).toStrictEqual(["Image 1"]);
    });
    // Listed in context, so it is valid; without text the draft is only empty.
    expect(availability()).toBe("empty");

    click("Close");
    expect(listed()).toStrictEqual(["Image 1"]);

    click("Attach stranger");
    await waitFor(() => {
      expect(availability()).toBe("missing-attachment");
    });
  });

  it("quotes text at the end of the draft, with the caret below it", async () => {
    const send = vi.fn<(message: ComposerMessage) => void>();
    render(<Host onSubmit={send} />);
    await screen.findByRole("textbox");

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
});
