import { fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { FileLink } from "#blocks/file-link";
import type { FileLinkProps } from "#blocks/file-link";

const file = { fileId: "notes.txt", mediaType: "text/plain", bytes: 5 };
const revoke = vi.fn<(url: string) => void>();

describe(FileLink, () => {
  beforeEach(() => {
    class TestURL extends URL {
      static override readonly revokeObjectURL = revoke;
    }

    vi.stubGlobal("URL", TestURL);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    revoke.mockClear();
  });

  it("loads once on demand and marks the pending button busy", async () => {
    const resolveFile = vi
      .fn<FileLinkProps["resolveFile"]>()
      .mockResolvedValue("https://example.org/a");

    render(<FileLink file={file} resolveFile={resolveFile} />);
    const button = screen.getByRole("button", { name: "Load text/plain" });

    expect(resolveFile).not.toHaveBeenCalled();

    fireEvent.click(button);
    fireEvent.click(button);

    expect(resolveFile).toHaveBeenCalledExactlyOnceWith(file);
    expect(button.getAttribute("aria-busy")).toBe("true");

    await screen.findByRole("link");
  });

  it("transfers keyboard focus and owns the URL until unmount", async () => {
    const source = "blob:https://example.org/a";

    const resolveFile = vi
      .fn<FileLinkProps["resolveFile"]>()
      .mockResolvedValue(source);

    const { unmount } = render(
      <div dir="rtl">
        <FileLink file={file} resolveFile={resolveFile} />
      </div>
    );

    const button = screen.getByRole("button");
    button.focus();
    fireEvent.click(button);

    const link = await screen.findByRole("link", {
      name: "Download text/plain",
    });

    expect(link.getAttribute("download")).toBe(file.fileId);
    expect(link.getAttribute("href")).toBe(source);
    expect(document.activeElement).toBe(link);
    expect(revoke).not.toHaveBeenCalled();

    unmount();

    expect(revoke).toHaveBeenCalledExactlyOnceWith(source);
  });

  it("disposes a late result after unmount", async () => {
    const result = Promise.resolve("blob:https://example.org/late");

    const resolveFile = vi
      .fn<FileLinkProps["resolveFile"]>()
      .mockReturnValue(result);

    const { unmount } = render(
      <FileLink file={file} resolveFile={resolveFile} />
    );

    fireEvent.click(screen.getByRole("button"));
    unmount();
    await result;

    expect(revoke).toHaveBeenCalledExactlyOnceWith(
      "blob:https://example.org/late"
    );
  });

  it("resets the download on replacement and leaves HTTPS URLs alone", async () => {
    const resolveFile = vi
      .fn<FileLinkProps["resolveFile"]>()
      .mockResolvedValueOnce("blob:https://example.org/old")
      .mockResolvedValueOnce("https://example.org/new");

    const { rerender, unmount } = render(
      <FileLink file={file} resolveFile={resolveFile} />
    );

    fireEvent.click(screen.getByRole("button"));
    await screen.findByRole("link");
    rerender(
      <FileLink file={{ ...file, fileId: "new" }} resolveFile={resolveFile} />
    );

    expect(screen.queryByRole("link")).toBeNull();

    fireEvent.click(screen.getByRole("button"));

    const link = await screen.findByRole("link");

    expect(link.getAttribute("href")).toBe("https://example.org/new");

    unmount();

    expect(revoke).toHaveBeenCalledExactlyOnceWith(
      "blob:https://example.org/old"
    );
  });

  it.each([
    // oxlint-disable-next-line eslint/no-script-url -- hostile resolver input must never become a link.
    "javascript:alert(1)",
    "data:image/png,wrong",
    "http://example.org",
    "https://user@example.org",
    "/private",
    "blob:",
  ])("rejects %s", async (source) => {
    const resolveFile = vi
      .fn<FileLinkProps["resolveFile"]>()
      .mockResolvedValue(source);

    render(
      <FileLink file={file} resolveFile={resolveFile} fallback="Unavailable" />
    );
    fireEvent.click(screen.getByRole("button"));
    await screen.findByText("Unavailable");

    expect(screen.queryByRole("link")).toBeNull();
  });

  it("rejects malformed media types without calling storage", () => {
    const resolveFile = vi.fn<FileLinkProps["resolveFile"]>();
    render(
      <FileLink
        file={{ ...file, mediaType: "invalid" }}
        resolveFile={resolveFile}
      />
    );

    expect(screen.getByRole("status").textContent).toBe("File unavailable");
    expect(resolveFile).not.toHaveBeenCalled();
  });

  it("keeps storage errors private", async () => {
    const resolveFile = vi
      .fn<FileLinkProps["resolveFile"]>()
      .mockRejectedValue(new Error("private"));

    render(<FileLink file={file} resolveFile={resolveFile} />);
    fireEvent.click(screen.getByRole("button"));
    await screen.findByText("File unavailable");

    expect(screen.queryByText("private")).toBeNull();
  });
});
