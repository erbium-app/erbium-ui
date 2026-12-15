// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { useReferenceGallery } from "./index";

const Gallery = () => {
  const { triggers } = useReferenceGallery();

  return <output>{triggers.size}</output>;
};

describe("reference preview on the server", () => {
  it("starts with no mounted triggers", () => {
    expect(renderToString(<Gallery />)).toBe("<output>0</output>");
  });
});
