import { describe, expect, it } from "vite-plus/test";

import { generatedFile, resolveFile } from "./tools";

describe("generated downloads", () => {
  const file = generatedFile("A rainy afternoon", 0);

  it("returns a temporary URL for a verified image", async () => {
    const source = await resolveFile(file);

    try {
      expect(source.startsWith("blob:")).toBeTruthy();
    } finally {
      URL.revokeObjectURL(source);
    }
  });

  it("rejects mismatched media types and sizes", async () => {
    await expect(
      resolveFile({ ...file, mediaType: "image/png" })
    ).rejects.toThrow("File unavailable");
    await expect(resolveFile({ ...file, bytes: 0 })).rejects.toThrow(
      "File unavailable"
    );
  });
});
