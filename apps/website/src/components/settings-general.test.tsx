// @vitest-environment jsdom
import { toast } from "@erbium/ui/components/toast";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { SettingsGeneral } from "./settings-general";

const workspace = {
  description: "",
  id: "ws-atlas",
  name: "Atlas",
  organization: {
    id: "org-erbium",
    name: "Erbium Labs",
    slug: "erbium-labs",
  },
  slug: "atlas",
};

describe(SettingsGeneral, () => {
  beforeEach(() => {
    class Observer {
      observe = vi.fn<() => void>();
      unobserve = vi.fn<() => void>();
      disconnect = vi.fn<() => void>();
    }

    vi.stubGlobal("ResizeObserver", Observer);
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("validates edits and saves valid ones after a pause", () => {
    const add = vi.spyOn(toast, "add").mockReturnValue("toast-id");

    render(<SettingsGeneral workspace={workspace} />);
    const url = screen.getByRole("textbox", { name: "URL" });

    fireEvent.change(url, { target: { value: "Bad Slug" } });

    expect(
      screen.getByText("Use lowercase letters, numbers, and hyphens.")
    ).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(add).not.toHaveBeenCalled();

    fireEvent.change(url, { target: { value: "atlas-labs" } });

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(add).toHaveBeenCalledWith({
      id: "workspace-saved",
      title: "Workspace saved",
    });
  });
});
