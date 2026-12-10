import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vite-plus/test";

// jsdom does no layout, so it has no ResizeObserver; components only need it to exist.
vi.stubGlobal(
  "ResizeObserver",
  class {
    readonly disconnect = vi.fn<() => void>();
    readonly observe = vi.fn<() => void>();
    readonly unobserve = vi.fn<() => void>();
  }
);

afterEach(() => {
  cleanup();
});
