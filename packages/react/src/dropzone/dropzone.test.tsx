import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Dropzone } from "./index";
import type { DropzoneRootProps } from "./index";

type OnFiles = NonNullable<DropzoneRootProps["onFiles"]>;

const photo = new File(["x"], "photo.png", { type: "image/png" });
const notes = new File(["x"], "notes.txt", { type: "text/plain" });

/** A drag event as browsers send it, which jsdom cannot build. */
const drag = (
  type: string,
  target: Element,
  { files = [photo], types }: { files?: File[]; types?: string[] } = {}
) => {
  const event = new Event(type, { bubbles: true, cancelable: true });

  Object.defineProperties(event, {
    clientX: { value: 10 },
    clientY: { value: 10 },
    dataTransfer: {
      value: {
        dropEffect: "none",
        items: files.map((file) => ({
          getAsFile: () => file,
          kind: "file",
          type: file.type,
          webkitGetAsEntry: () => null,
        })),
        types: types ?? (files.length > 0 ? ["Files"] : ["text/plain"]),
        files,
      },
    },
    relatedTarget: { value: null },
  });

  act(() => {
    target.dispatchEvent(event);
  });

  return event;
};

/** Which drag attributes a dropzone shows. */
const dragOf = (name: string) => {
  const { dataset } = screen.getByTestId(name);

  return {
    dragging: dataset.dragging !== undefined,
    over: dataset.dragOver !== undefined,
  };
};

const pickerOf = (name: string) => {
  const input = screen.getByTestId(name).querySelector("input[type=file]");

  if (!(input instanceof HTMLInputElement)) {
    throw new TypeError("The dropzone has no file input.");
  }

  return input;
};

const Zone = ({
  name,
  children,
  ...props
}: DropzoneRootProps & { name: string }) => (
  <Dropzone.Root data-testid={name} {...props}>
    {children}
  </Dropzone.Root>
);

describe("Dropzone routing", () => {
  it("keeps a modal without a dropzone from attaching to the background", () => {
    const onFiles = vi.fn<OnFiles>();
    render(
      <>
        <div inert>
          <Zone name="composer" target="page" onFiles={onFiles} />
        </div>
        <p>Dialog</p>
      </>
    );
    const drop = drag("drop", screen.getByText("Dialog"));

    expect(drop.defaultPrevented).toBeTruthy();
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("shows a page dropzone while files are dragged anywhere", () => {
    render(
      <>
        <p>Transcript</p>
        <Zone name="composer" target="page" />
      </>
    );

    const over = drag("dragover", screen.getByText("Transcript"));

    expect(over.defaultPrevented).toBeTruthy();
    expect(dragOf("composer")).toStrictEqual({ dragging: true, over: false });
  });

  it("delivers a drop anywhere on the page to the page dropzone once", () => {
    const onFiles = vi.fn<OnFiles>();

    render(
      <>
        <p>Transcript</p>
        <Zone name="composer" target="page" onFiles={onFiles} />
      </>
    );

    const drop = drag("drop", screen.getByText("Transcript"));

    expect(drop.defaultPrevented).toBeTruthy();
    expect(onFiles).toHaveBeenCalledExactlyOnceWith(
      [photo],
      expect.objectContaining({ origin: "drop", rejected: [] })
    );
    expect(dragOf("composer").dragging).toBeFalsy();
  });

  it("lets a local dropzone under the pointer win over the page", () => {
    const page = vi.fn<OnFiles>();
    const local = vi.fn<OnFiles>();

    render(
      <>
        <Zone name="composer" target="page" onFiles={page} />
        <Zone name="form" onFiles={local}>
          <span>Inside</span>
        </Zone>
      </>
    );

    drag("dragover", screen.getByText("Inside"));

    expect([dragOf("form"), dragOf("composer")]).toStrictEqual([
      { dragging: true, over: true },
      { dragging: false, over: false },
    ]);

    drag("drop", screen.getByText("Inside"));

    expect(local).toHaveBeenCalledOnce();
    expect(page).not.toHaveBeenCalled();
  });

  it("routes page drops to the page dropzone opened most recently", () => {
    const composer = vi.fn<OnFiles>();
    const dialog = vi.fn<OnFiles>();

    const Page = ({ open }: { open: boolean }) => (
      <>
        <p>Backdrop</p>
        <Zone name="composer" target="page" onFiles={composer} />
        {open ? <Zone name="dialog" target="page" onFiles={dialog} /> : null}
      </>
    );

    const { rerender } = render(<Page open />);

    drag("dragover", screen.getByText("Backdrop"));

    expect([
      dragOf("dialog").dragging,
      dragOf("composer").dragging,
    ]).toStrictEqual([true, false]);

    drag("drop", screen.getByText("Backdrop"));

    expect(dialog).toHaveBeenCalledOnce();

    rerender(<Page open={false} />);
    drag("drop", screen.getByText("Backdrop"));

    expect(composer).toHaveBeenCalledOnce();
  });

  it("prefers the page dropzone the user worked in last", () => {
    const first = vi.fn<OnFiles>();
    const second = vi.fn<OnFiles>();

    render(
      <>
        <p>Elsewhere</p>
        <Zone name="first" target="page" onFiles={first}>
          <button type="button">Focus first</button>
        </Zone>
        <Zone name="second" target="page" onFiles={second} />
      </>
    );

    fireEvent.pointerDown(screen.getByText("Focus first"));
    drag("drop", screen.getByText("Elsewhere"));

    expect(first).toHaveBeenCalledOnce();
    expect(second).not.toHaveBeenCalled();
  });

  it("blocks drops on a disabled dropzone without opening the file", () => {
    const page = vi.fn<OnFiles>();
    const local = vi.fn<OnFiles>();

    render(
      <>
        <Zone name="composer" target="page" onFiles={page} />
        <Zone name="locked" disabled onFiles={local} />
      </>
    );

    drag("dragover", screen.getByTestId("locked"));

    expect([dragOf("locked").over, dragOf("composer").dragging]).toStrictEqual([
      true,
      false,
    ]);

    const drop = drag("drop", screen.getByTestId("locked"));

    expect(drop.defaultPrevented).toBeTruthy();
    expect(page).not.toHaveBeenCalled();
    expect(local).toHaveBeenCalledExactlyOnceWith(
      [],
      expect.objectContaining({
        rejected: [{ file: photo, reason: "disabled" }],
      })
    );
  });

  it("leaves text, link and editor drags alone", () => {
    const onFiles = vi.fn<OnFiles>();

    render(
      <>
        <input aria-label="Message" />
        <Zone name="composer" target="page" onFiles={onFiles} />
      </>
    );

    const field = screen.getByRole("textbox");
    const editorDrag = { types: ["Files", "application/x-prosemirror-slice"] };

    expect(
      [
        drag("dragover", field, { files: [] }),
        drag("drop", field, { files: [] }),
        drag("drop", field, editorDrag),
      ].map((event) => event.defaultPrevented)
    ).toStrictEqual([false, false, false]);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("treats drags that started in the page as content", () => {
    const onFiles = vi.fn<OnFiles>();

    render(<Zone name="composer" target="page" onFiles={onFiles} />);

    fireEvent.dragStart(document.body);
    drag("drop", document.body);

    expect(onFiles).not.toHaveBeenCalled();

    drag("drop", document.body);

    expect(onFiles).toHaveBeenCalledOnce();
  });

  it("skips a drop that an inner handler already took", () => {
    const onFiles = vi.fn<OnFiles>();

    render(
      <Zone name="composer" target="page" onFiles={onFiles}>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- stands in for an editor's drop handler. */}
        <div
          data-testid="editor"
          onDrop={(event) => {
            event.preventDefault();
          }}
        />
      </Zone>
    );

    drag("drop", screen.getByTestId("editor"));

    expect(onFiles).not.toHaveBeenCalled();
  });

  it("checks picked files against the rules", () => {
    const onFiles = vi.fn<OnFiles>();

    render(<Zone name="zone" accept="image/*" onFiles={onFiles} />);

    expect(pickerOf("zone").accept).toBe("image/*");

    fireEvent.change(pickerOf("zone"), { target: { files: [photo, notes] } });

    expect(onFiles).toHaveBeenCalledExactlyOnceWith(
      [photo],
      expect.objectContaining({
        origin: "picker",
        rejected: [{ file: notes, reason: "type" }],
      })
    );
  });

  it("receives files pasted outside text fields", () => {
    const onFiles = vi.fn<OnFiles>();

    render(
      <Zone name="zone" onFiles={onFiles}>
        <Dropzone.Trigger>Choose files</Dropzone.Trigger>
      </Zone>
    );

    fireEvent.paste(screen.getByText("Choose files"), {
      clipboardData: { files: [photo], types: ["Files"] },
    });

    expect(onFiles).toHaveBeenCalledExactlyOnceWith(
      [photo],
      expect.objectContaining({ origin: "paste" })
    );
  });

  it("opens the picker from the trigger", () => {
    render(
      <Zone name="zone">
        <Dropzone.Trigger>Choose files</Dropzone.Trigger>
      </Zone>
    );

    const click = vi.spyOn(pickerOf("zone"), "click");

    fireEvent.click(screen.getByRole("button", { name: "Choose files" }));

    expect(click).toHaveBeenCalledOnce();
  });

  it("clears the drag when it leaves the window", () => {
    vi.useFakeTimers();

    try {
      render(<Zone name="composer" target="page" />);
      drag("dragover", document.body);

      expect(dragOf("composer").dragging).toBeTruthy();

      drag("dragleave", document.body);
      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(dragOf("composer").dragging).toBeFalsy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops listening once the last dropzone unmounts", () => {
    const { unmount } = render(<Zone name="composer" target="page" />);

    unmount();

    expect(drag("dragover", document.body).defaultPrevented).toBeFalsy();
  });
});
