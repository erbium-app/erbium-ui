import { cleanup } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

// jsdom has no layout and leaves ranges without measuring methods. ProseMirror measures one when
// a command scrolls the selection into view, such as a quote, so give ranges the empty box that
// jsdom gives elements. Node test files have no `Range` at all.
if (globalThis.Range !== undefined && !("getClientRects" in Range.prototype)) {
  Object.assign(Range.prototype, {
    getBoundingClientRect: () =>
      document.createElement("span").getBoundingClientRect(),
    getClientRects: () => document.createElement("span").getClientRects(),
  });
}

afterEach(() => {
  cleanup();
});
