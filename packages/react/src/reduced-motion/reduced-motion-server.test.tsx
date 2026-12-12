// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { prefersReducedMotion, useReducedMotion } from "./index";

const Preference = () => (
  <span>{useReducedMotion() ? "reduce" : "default"}</span>
);

describe("Reduced motion on the server", () => {
  it("renders without a window", () => {
    expect(renderToString(<Preference />)).toBe("<span>default</span>");
    expect(prefersReducedMotion()).toBeFalsy();
  });
});
