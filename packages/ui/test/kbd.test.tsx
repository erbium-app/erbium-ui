import { HotkeysProvider, useHotkey } from "@tanstack/react-hotkeys";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Kbd, KbdHint } from "#components/kbd";

const Hinted = () => {
  useHotkey("Mod+Shift+K", () => {});

  return (
    <div className="relative">
      <KbdHint hotkey="Mod+Shift+K" />
    </div>
  );
};

describe(Kbd, () => {
  it("takes its symbols from the provider unless told otherwise", () => {
    render(
      <HotkeysProvider
        defaultOptions={{
          formatForDisplay: { useSymbols: false },
          platform: "mac",
        }}
      >
        <Kbd hotkey="Mod+S" />
        <Kbd hotkey="Mod+P" useSymbols />
      </HotkeysProvider>
    );

    expect(screen.getByText("Cmd+S")).toBeDefined();
    expect(screen.getByText("⌘ P")).toBeDefined();
  });
});

describe(KbdHint, () => {
  it("takes `exact` from the provider", async () => {
    render(
      <HotkeysProvider
        defaultOptions={{
          hotkeyHint: { delay: 0, exact: true },
          platform: "windows",
        }}
      >
        <Hinted />
      </HotkeysProvider>
    );

    fireEvent.keyDown(document, { code: "ControlLeft", key: "Control" });

    expect(screen.queryByText("Ctrl+Shift+K")).toBeNull();

    fireEvent.keyDown(document, {
      code: "ShiftLeft",
      ctrlKey: true,
      key: "Shift",
    });

    const hint = await screen.findByText("Ctrl+Shift+K");

    expect(hint).toBeDefined();
  });
});
