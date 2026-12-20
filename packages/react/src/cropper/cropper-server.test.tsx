// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { SelectionCropper } from "./client";

describe("server rendering", () => {
  it("renders the shell without a DOM, with the media hidden until measured", () => {
    const html = renderToString(
      <SelectionCropper.Root>
        <SelectionCropper.Viewport>
          <SelectionCropper.Image src="photo.png" />
          <SelectionCropper.Selection />
        </SelectionCropper.Viewport>
      </SelectionCropper.Root>
    );

    expect(html).toContain('role="application"');
    expect(html).toContain("visibility:hidden");
    expect(html).toContain('data-position="se"');
  });
});
