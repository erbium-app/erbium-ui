// @vitest-environment node
import { describe, expect, it } from "vite-plus/test";

import {
  acceptAttribute,
  checkFiles,
  formatFileSize,
  isFileAccepted,
  isFileTransfer,
} from "./core";

const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type });

describe(isFileAccepted, () => {
  it("matches extensions, wildcards and MIME types without case", () => {
    const photo = file("Photo.PNG", "image/png");

    expect(isFileAccepted(photo, ".png")).toBeTruthy();
    expect(isFileAccepted(photo, "image/*")).toBeTruthy();
    expect(isFileAccepted(photo, "application/pdf, IMAGE/PNG")).toBeTruthy();
    expect(isFileAccepted(photo, "application/pdf, .jpg")).toBeFalsy();
  });

  it("accepts everything without rules and nothing typeless for a wildcard", () => {
    expect(isFileAccepted(file("a", ""), undefined)).toBeTruthy();
    expect(isFileAccepted(file("a", ""), "")).toBeTruthy();
    expect(isFileAccepted(file("a", ""), "image/*")).toBeFalsy();
  });
});

describe(checkFiles, () => {
  it("keeps valid files when others in the batch fail", () => {
    const folder = file("photos", "", 0);

    const files = [
      file("a.png", "image/png"),
      file("b.exe", "application/octet-stream"),
      file("c.png", "image/png", 2000),
      folder,
      file("d.png", "image/png"),
      file("e.png", "image/png"),
    ];

    const { accepted, rejected } = checkFiles(
      files,
      { accept: "image/*", maxFiles: 2, maxSize: 1000 },
      new Set([folder])
    );

    expect(accepted.map(({ name }) => name)).toStrictEqual(["a.png", "d.png"]);
    expect(
      rejected.map(({ file: { name }, reason }) => [name, reason])
    ).toStrictEqual([
      ["b.exe", "type"],
      ["c.png", "size"],
      ["photos", "folder"],
      ["e.png", "count"],
    ]);
  });

  it("rejects empty typeless items, which are usually folders", () => {
    expect(checkFiles([file("x", "", 0)]).rejected[0]?.reason).toBe("empty");
    expect(checkFiles([file("x.txt", "text/plain", 0)]).accepted).toHaveLength(
      1
    );
  });
});

describe(isFileTransfer, () => {
  it("tells file drags from text and editor drags", () => {
    expect(isFileTransfer(["Files"])).toBeTruthy();
    expect(isFileTransfer(["application/x-moz-file"])).toBeTruthy();
    expect(isFileTransfer(["text/plain", "text/uri-list"])).toBeFalsy();
    expect(
      isFileTransfer(["Files", "application/x-prosemirror-slice", "text/html"])
    ).toBeFalsy();
    expect(isFileTransfer(undefined)).toBeFalsy();
  });
});

describe("formatting", () => {
  it("joins accept entries and formats sizes", () => {
    expect(acceptAttribute("image/*, .PDF ")).toBe("image/*,.pdf");
    expect(acceptAttribute(" , ")).toBeUndefined();
    expect(formatFileSize(1_800_000, "en")).toBe("1.8 MB");
    expect(formatFileSize(512, "en")).toBe("512 byte");
  });

  it("moves a size that rounds to 1000 up a unit and reads non-finite sizes as 0", () => {
    expect(
      [999_499, 999_500, 999_999, 9950, Number.NaN, Infinity].map((bytes) =>
        formatFileSize(bytes, "en")
      )
    ).toStrictEqual(["999 kB", "1 MB", "1 MB", "10 kB", "0 byte", "0 byte"]);
  });
});
