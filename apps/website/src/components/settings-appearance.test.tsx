// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { SettingsAppearance } from "./settings-appearance";

describe(SettingsAppearance, () => {
  beforeEach(() => {
    class Observer {
      observe = vi.fn<() => void>();
      unobserve = vi.fn<() => void>();
      disconnect = vi.fn<() => void>();
    }

    vi.stubGlobal("ResizeObserver", Observer);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        addEventListener: vi.fn<() => void>(),
        matches: false,
        media: "",
        removeEventListener: vi.fn<() => void>(),
      }))
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the theme choices without a missing field context", () => {
    render(<SettingsAppearance />);

    expect(screen.getByRole("radiogroup", { name: "Theme" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "System" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Light" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeDefined();
  });
});
