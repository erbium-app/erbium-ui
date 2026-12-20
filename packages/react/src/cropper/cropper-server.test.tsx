// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Cropper } from "./client";

describe("server rendering", () => {
  it("renders the shell without a DOM, with the media hidden until measured", () => {
    const html = renderToString(
      <Cropper.Root>
        <Cropper.Viewport>
          <Cropper.Image src="photo.png" />
          <Cropper.Selection />
        </Cropper.Viewport>
      </Cropper.Root>
    );

    expect(html).toContain('role="application"');
    expect(html).toContain("visibility:hidden");
    expect(html).toContain('data-position="se"');
  });
});
