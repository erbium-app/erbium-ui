import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Approval, ApprovalActions, ApprovalTitle } from "#blocks/approval";
import { ContextMeter } from "#blocks/context-meter";
import { Button } from "#components/button";

const ask = (onAllow: () => void) => (
  <Approval>
    <ApprovalTitle>Run a command?</ApprovalTitle>
    <ApprovalActions>
      <Button hotkey="Mod+Enter" onClick={onAllow}>
        Allow
      </Button>
    </ApprovalActions>
  </Approval>
);

describe(Approval, () => {
  it("takes the focus itself, never an answer, and only when nothing has it", () => {
    const { rerender } = render(ask(vi.fn<() => void>()));
    const request = screen.getByRole("region", { name: "Run a command?" });

    expect(document.activeElement).toBe(request);

    rerender(<input key="search" aria-label="Search" />);
    const search = screen.getByRole("textbox");
    search.focus();
    rerender(
      <>
        <input key="search" aria-label="Search" />
        {ask(vi.fn<() => void>())}
      </>
    );

    expect(document.activeElement).not.toBe(screen.getByRole("region"));
  });

  it("is answered by its key, not by a held one or the rest of a double click", () => {
    const onAllow = vi.fn<() => void>();
    render(ask(onAllow));
    const allow = screen.getByRole("button", { name: "Allow" });
    fireEvent.click(allow, { detail: 2 });
    const held = { ctrlKey: true, key: "Enter", repeat: true };
    fireEvent.keyDown(document.body, held);

    expect(onAllow).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { ...held, repeat: false });

    expect(onAllow).toHaveBeenCalledOnce();
  });
});

describe(ContextMeter, () => {
  it.each([
    [50_000, "ok"],
    [160_000, "high"],
    [260_000, "full"],
  ])("shows %i of 200K tokens as %s", (used, level) => {
    render(<ContextMeter used={used} limit={200_000} />);
    const ring = screen.getByRole("button", { name: /^Context: .+ \/ 200K$/u });

    expect(ring.dataset.level).toBe(level);
    expect(ring.querySelector("svg")?.getAttribute("stroke-width")).toBe("10%");
    expect(
      ring
        .querySelector('[data-slot="meter-ring-indicator"]')
        ?.getAttribute("stroke-linecap")
    ).toBe("round");

    act(() => {
      ring.click();
    });
    const { ariaValueNow } = screen.getByRole("meter", { name: "Context" });

    expect(Number(ariaValueNow)).toBeLessThanOrEqual(100);
  });
});
