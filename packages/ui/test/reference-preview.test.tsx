import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Lightbox, LightboxGallery, LightboxTrigger } from "#blocks/lightbox";
import {
  ReferenceAttachment,
  ReferenceMention,
  ReferencePreview,
  ReferencePreviewImage,
  ReferencePreviewTrigger,
} from "#blocks/reference-preview";
import type { ReferencePreviewResolver } from "#blocks/reference-preview";
import {
  Attachment,
  AttachmentMedia,
  AttachmentTrigger,
} from "#components/attachment";
import { Button } from "#components/button";
import {
  createComposerExtensions,
  Editor,
  EditorContent,
  useEditorInstance,
} from "#editor/editor";
import { createEditorReferenceExtensions } from "#editor/editor-reference";

const pose: EditorReference = {
  scope: "draft-1",
  id: "upload-a",
  kind: "image",
  label: "Image 1",
};

const revoked: EditorReference = {
  scope: "chat-2",
  id: "message-4/image-0",
  kind: "image",
  label: "Image 1",
};

const resolve: ReferencePreviewResolver = (reference) => {
  if (reference.id === pose.id && reference.scope === pose.scope) {
    return {
      status: "ready",
      label: "Image 1",
      source: "Attached",
      thumbnail: "https://cdn.test/pose-48.jpg",
      image: { src: "https://cdn.test/pose-512.jpg", alt: "A dancer mid-turn" },
      full: {
        src: "https://cdn.test/pose-2048.jpg",
        width: 2048,
        height: 1536,
      },
    };
  }

  return reference.scope === "chat-2"
    ? { status: "denied", label: "Image 1", source: "Earlier in chat" }
    : undefined;
};

// Returning focus scrolls the editor's selection into view; jsdom ranges have no layout.
const layout = document.createElement("span");

Object.assign(Range.prototype, {
  getBoundingClientRect: () => layout.getBoundingClientRect(),
  getClientRects: () => layout.getClientRects(),
});

// The lightbox waits for running animations before it settles; jsdom has none.
Object.assign(Element.prototype, { getAnimations: () => [] });

type EditorInstance = NonNullable<ReturnType<typeof useEditorInstance>>;

const Capture = ({
  onEditor,
}: {
  onEditor: (editor: EditorInstance) => void;
}) => {
  const editor = useEditorInstance();

  useEffect(() => {
    if (editor) {
      onEditor(editor);
    }
  }, [editor, onEditor]);

  return null;
};

const saveAction = (save: (reference: { id: string }) => void) =>
  function renderSave(reference: { id: string }) {
    return (
      <Button
        size="xs"
        variant="secondary"
        onClick={() => {
          save(reference);
        }}
      >
        Save as Element
      </Button>
    );
  };

const Composer = ({
  onChatKey,
  onSend,
  save,
  onEditor,
}: {
  onChatKey: () => void;
  onSend: () => void;
  save: (reference: { id: string }) => void;
  onEditor: (editor: EditorInstance) => void;
}) => (
  // The chat stops a run on Escape unless something inside handled the key.
  // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the test stands in for a chat's key handling.
  <div
    onKeyDown={(event) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        onChatKey();
      }
    }}
  >
    <ReferencePreview resolve={resolve} renderActions={saveAction(save)}>
      <Attachment size="xs">
        <AttachmentTrigger
          aria-label="Image 1, attached"
          render={<ReferencePreviewTrigger reference={pose} />}
        >
          <AttachmentMedia variant="image">
            <ReferencePreviewImage alt="" src="https://cdn.test/pose-96.jpg" />
          </AttachmentMedia>
        </AttachmentTrigger>
      </Attachment>
      <Editor
        label="Prompt"
        extensions={createComposerExtensions({
          extensions: createEditorReferenceExtensions(),
          onSubmit: onSend,
        })}
        defaultValue={{
          type: "doc",
          attrs: { attachments: [pose] },
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Pose from " },
                { type: "reference", attrs: pose },
                { type: "text", text: ", not " },
                { type: "reference", attrs: revoked },
              ],
            },
          ],
        }}
      >
        <EditorContent />
        <Capture onEditor={onEditor} />
      </Editor>
    </ReferencePreview>
  </div>
);

const setup = async () => {
  const onChatKey = vi.fn<() => void>();
  const onSend = vi.fn<() => void>();
  const save = vi.fn<(reference: { id: string }) => void>();

  const mounted = new Map<"editor", EditorInstance>();

  render(
    <Composer
      onChatKey={onChatKey}
      onSend={onSend}
      save={save}
      onEditor={(instance) => {
        mounted.set("editor", instance);
      }}
    />
  );

  const surface = await screen.findByRole("textbox", { name: "Prompt" });

  const editor = mounted.get("editor");

  if (editor === undefined) {
    throw new Error("The editor did not mount.");
  }

  return { editor, onChatKey, onSend, save, surface };
};

describe("reference preview", () => {
  it("opens the selected message attachment and navigates to its sibling", async () => {
    const images = [
      {
        id: "first",
        label: "First image",
        width: 1200,
        height: 1600,
        src: "https://cdn.test/first.jpg",
      },
      {
        id: "second",
        label: "Second image",
        src: "https://cdn.test/second.jpg",
        width: 1600,
        height: 1200,
      },
    ];

    render(
      <Lightbox>
        {images.map(({ id, label }) => (
          <Attachment key={id}>
            <LightboxTrigger
              itemId={id}
              render={<AttachmentTrigger />}
              aria-label={`Preview ${label}`}
            />
          </Attachment>
        ))}
        <LightboxGallery items={images} label="Message images" />
      </Lightbox>
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Preview Second image" })
    );

    const viewer = await screen.findByRole("dialog", {
      name: "Message images",
    });

    // No image load events have fired. Both slides must already fit their zoom containers.
    expect(
      Array.from(
        viewer.querySelectorAll<HTMLElement>("[data-slot=lightbox-media]"),
        (media) => media.style.aspectRatio
      )
    ).toStrictEqual(["1200 / 1600", "1600 / 1200"]);
    expect(
      viewer.querySelector("[data-slot=lightbox-step-indicator]")
    ).not.toBeNull();

    const caption = () =>
      viewer.querySelector("[data-slot=lightbox-caption]")?.textContent;

    await waitFor(() => {
      expect(caption()).toBe("Second image");
    });
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    await waitFor(() => {
      expect(caption()).toBe("First image");
    });
  });

  it("scrolls the trigger of the image paged to into view, so closing lands on it", async () => {
    const images = ["first", "second"].map((id) => ({
      id,
      label: id,
      width: 1600,
      height: 1200,
      src: `https://cdn.test/${id}.jpg`,
    }));

    const scrolled: Element[] = [];

    // jsdom has no layout, so record which trigger the lightbox asks to scroll into view.
    vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(
      function record(this: Element) {
        scrolled.push(this);
      }
    );

    render(
      <Lightbox>
        {images.map(({ id }) => (
          <Attachment key={id}>
            <LightboxTrigger
              itemId={id}
              render={<AttachmentTrigger />}
              aria-label={`Open ${id}`}
            />
          </Attachment>
        ))}
        <LightboxGallery items={images} label="Images" />
      </Lightbox>
    );
    fireEvent.click(screen.getByRole("button", { name: "Open first" }));
    await screen.findByRole("dialog", { name: "Images" });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    const second = screen.getByRole("button", {
      hidden: true,
      name: "Open second",
    });

    await waitFor(() => {
      expect(scrolled).toContain(second);
    });
  });

  it("draws mentions from the host's resolution without leaking identity", async () => {
    const { surface } = await setup();

    const mentions = await screen.findAllByRole("button", {
      name: /^Image 1/u,
    });

    expect(
      mentions.map((mention) => mention.getAttribute("aria-label"))
    ).toStrictEqual([
      "Image 1, attached",
      "Image 1",
      "Image 1, You don’t have access to this",
    ]);
    expect(surface.textContent).toBe("Pose from Image 1, not Image 1");
    expect(
      surface.querySelector("[data-slot=chip-media] img")?.getAttribute("src")
    ).toBe("https://cdn.test/pose-48.jpg");
    expect(surface.querySelectorAll("[data-slot=chip-label]")).toHaveLength(2);
    expect(surface.outerHTML).not.toMatch(/upload-a|draft-1|message-4|chat-2/u);
  });

  it("opens the lightbox from a mention, keeps Escape from the chat and returns focus", async () => {
    const { editor, onChatKey, save, surface } = await setup();

    act(() => {
      surface.focus();
      editor.commands.setTextSelection(3);
    });

    const [, mention] = screen.getAllByRole("button", { name: /^Image 1/u });

    if (!mention) {
      throw new Error("Missing second image mention");
    }

    fireEvent.mouseDown(mention);
    fireEvent.click(mention);

    const viewer = await screen.findByRole("dialog");

    expect(viewer.textContent).not.toContain("Attached");

    fireEvent.click(screen.getByRole("button", { name: "Save as Element" }));
    fireEvent.keyDown(viewer, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    // The lightbox returns focus a frame after it closes.
    await waitFor(() => {
      expect(document.activeElement).toBe(surface);
    });

    expect({
      saved: save.mock.calls.map(([reference]) => reference.id),
      chat: onChatKey.mock.calls.length,
      focus: document.activeElement === surface,
      selection: editor.state.selection.from,
    }).toStrictEqual({ saved: [pose.id], chat: 0, focus: true, selection: 3 });
  });

  it("opens a selected mention with Enter instead of sending, without stale media", async () => {
    const { editor, onSend, surface } = await setup();

    let position = -1;

    editor.state.doc.descendants((node, offset) => {
      if (node.type.name === "reference" && node.attrs.scope === "chat-2") {
        position = offset;
      }
    });

    act(() => {
      surface.focus();
      editor.commands.setNodeSelection(position);
    });
    fireEvent.keyDown(surface, { key: "Enter" });

    const viewer = await screen.findByRole("dialog");
    // The ready image comes first in the document; the denied one opens as the second slide.
    const slide = await screen.findByRole("group", { name: "2 of 2" });

    expect({
      sent: onSend.mock.calls.length,
      denied: slide.textContent?.includes("You don’t have access"),
      images: slide.querySelectorAll("img").length,
      actions: screen.queryAllByRole("button", { name: "Save as Element" })
        .length,
      slides: viewer.querySelectorAll("[data-slot=lightbox-item]").length,
    }).toStrictEqual({
      sent: 0,
      denied: true,
      images: 0,
      actions: 0,
      slides: 2,
    });
  });

  it("recovers from a broken thumbnail and drops actions on revocation", async () => {
    const save = vi.fn<() => void>();

    const preview = (resolver: ReferencePreviewResolver) => (
      <ReferencePreview resolve={resolver} renderActions={saveAction(save)}>
        <ReferenceMention reference={pose} />
      </ReferencePreview>
    );

    const { rerender } = render(preview(resolve));
    fireEvent.click(screen.getByRole("button", { name: "Image 1" }));
    const details = await screen.findByRole("dialog");
    fireEvent.error(screen.getByRole("img", { name: "A dancer mid-turn" }));

    expect(details.textContent).toContain("Couldn’t load the preview");

    rerender(
      preview(() => ({
        status: "ready",
        image: { src: "https://cdn.test/new", alt: "New preview" },
      }))
    );

    expect(screen.getByRole("img", { name: "New preview" })).toBeDefined();

    rerender(preview(() => ({ status: "denied" })));

    expect(details.querySelector("img")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Save as Element" })
    ).toBeNull();
  });

  it("loads the full image only when the lightbox opens", async () => {
    render(
      <ReferencePreview resolve={resolve}>
        <ReferenceMention reference={pose} />
      </ReferencePreview>
    );
    const trigger = screen.getByRole("button", { name: "Image 1" });
    act(() => {
      trigger.focus();
    });

    const quickLook = await waitFor(
      () => {
        const src = document
          .querySelector("[data-slot=reference-preview-hover] img")
          ?.getAttribute("src");

        if (src === undefined || src === null) {
          throw new Error("The quick look has not opened");
        }

        return src;
      },
      { timeout: 2000 }
    );

    fireEvent.click(trigger);

    const viewer = await screen.findByRole("dialog", {
      name: "Referenced images",
    });

    expect({
      quickLook,
      viewer: viewer.querySelector("img")?.getAttribute("src"),
      caption: viewer.querySelector("[data-slot=lightbox-caption]")
        ?.textContent,
      hover:
        document.querySelector<HTMLElement>(
          "[data-slot=reference-preview-hover]"
        )?.dataset.open ?? "closing",
    }).toStrictEqual({
      quickLook: "https://cdn.test/pose-512.jpg",
      viewer: "https://cdn.test/pose-2048.jpg",
      caption: "Image 1",
      hover: "closing",
    });
  });

  it("flips through every referenced image and shrinks back into the thumbnail", async () => {
    const light: EditorReference = {
      ...pose,
      id: "upload-b",
      label: "Image 2",
    };

    render(
      <ReferencePreview
        resolve={(reference) =>
          reference.id === light.id
            ? {
                status: "ready",
                thumbnail: "https://cdn.test/light-48.jpg",
                image: { src: "https://cdn.test/light-512.jpg", alt: "Light" },
              }
            : resolve(reference)
        }
      >
        <p>
          <ReferenceMention reference={pose} /> and{" "}
          <ReferenceMention reference={light} />, again{" "}
          <ReferenceMention reference={pose} />
        </p>
      </ReferencePreview>
    );
    const [, second] = screen.getAllByRole("button", { name: /^Image/u });

    if (!second) {
      throw new Error("Missing second image mention");
    }

    fireEvent.click(second);
    const viewer = await screen.findByRole("dialog");

    expect({
      slides: [...viewer.querySelectorAll("[data-slot=lightbox-item] img")].map(
        (image) => image.getAttribute("src")
      ),
      steps: screen.getAllByRole("button", { name: /^Image \d$/u }).length,
      morph: second
        .querySelector("[data-slot=chip-media] img")
        ?.matches("[data-morph-target]"),
    }).toStrictEqual({
      slides: [
        "https://cdn.test/pose-2048.jpg",
        "https://cdn.test/light-512.jpg",
      ],
      steps: 5,
      morph: true,
    });
  });

  it("shares the lightbox with attachment thumbnails", async () => {
    await setup();

    const trigger = screen.getByRole("button", { name: "Image 1, attached" });

    expect(trigger.dataset.slot).toBe("attachment-trigger");
    expect(
      trigger.querySelector<HTMLElement>(
        ":scope > [data-slot=attachment-media]"
      )?.dataset.variant
    ).toBe("image");

    fireEvent.click(trigger);

    const details = await screen.findByRole("dialog");

    expect(
      trigger.querySelector(
        "[data-slot=attachment-media] > img[data-morph-target]"
      )
    ).not.toBeNull();
    expect(details.querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.test/pose-2048.jpg"
    );
  });

  it("does not capture Escape from an unrelated surface", async () => {
    render(
      <ReferencePreview resolve={resolve}>
        <ReferenceMention reference={pose} />
      </ReferencePreview>
    );
    const trigger = screen.getByRole("button", { name: "Image 1" });
    act(() => {
      trigger.focus();
    });
    await waitFor(
      () => {
        expect(
          document.querySelector("[data-slot=reference-preview-hover]")
        ).not.toBeNull();
      },
      { timeout: 2000 }
    );
    // A different focused surface must still receive its own Escape.
    const other = vi.fn<() => void>();
    render(
      <button type="button" onKeyDown={other}>
        Other surface
      </button>
    );
    fireEvent.keyDown(screen.getByRole("button", { name: "Other surface" }), {
      key: "Escape",
    });

    expect(other).toHaveBeenCalledOnce();
  });

  it("shows a quick look on focus that Escape closes without reaching the chat", async () => {
    const onChatKey = vi.fn<() => void>();

    render(
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the test stands in for a chat's key handling.
      <div
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onChatKey();
          }
        }}
      >
        <ReferencePreview resolve={resolve}>
          <p>
            Matched <ReferenceMention reference={pose} /> as asked.
          </p>
        </ReferencePreview>
      </div>
    );

    const mention = screen.getByRole("button", { name: "Image 1" });

    act(() => {
      mention.focus();
    });

    await waitFor(
      () => {
        expect(
          document.querySelector("[data-slot=reference-preview-hover]")
        ).not.toBeNull();
      },
      { timeout: 2000 }
    );
    fireEvent.keyDown(mention, { key: "Escape" });

    await waitFor(() => {
      expect(
        document.querySelector("[data-slot=reference-preview-hover]")
      ).toBeNull();
    });

    expect([
      onChatKey.mock.calls.length,
      document.activeElement === mention,
    ]).toStrictEqual([0, true]);
  });

  it("opens nothing from a file that has no viewer, as a mention or a tile", async () => {
    const song: EditorReference = {
      scope: "draft-1",
      id: "upload-b",
      kind: "file",
      label: "song.mp3",
    };

    render(
      <ReferencePreview resolve={() => ({ status: "ready" })}>
        <ReferenceMention reference={song} />
        <ReferenceAttachment reference={song} />
      </ReferencePreview>
    );

    fireEvent.click(screen.getByRole("button", { name: "song.mp3" }));

    // An opening lightbox would show within a few frames.
    await expect(
      screen.findByRole("dialog", {}, { timeout: 100 })
    ).rejects.toThrow(/Unable to find role="dialog"/u);
    expect(screen.queryByRole("button", { name: "Open song.mp3" })).toBeNull();
  });

  it("draws the preview image in a chip and a tile when there is no thumbnail", () => {
    const { container } = render(
      <ReferencePreview
        resolve={() => ({
          status: "ready",
          image: { src: "https://cdn.test/office.jpg", alt: "Office" },
        })}
      >
        <ReferenceMention reference={pose} />
        <ReferenceAttachment reference={pose} />
      </ReferencePreview>
    );

    const pictures = [...container.querySelectorAll("img")].map((img) =>
      img.getAttribute("src")
    );

    expect(pictures).toStrictEqual([
      "https://cdn.test/office.jpg",
      "https://cdn.test/office.jpg",
    ]);
  });
});
