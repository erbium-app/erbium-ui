import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { ComposerModel, ComposerReasoning } from "#blocks/composer-model";

const models = [
  { label: "Swift", provider: "Direct", value: "direct/swift" },
  { label: "Swift", provider: "Relay", value: "relay/swift" },
  {
    label: "Deep",
    provider: "Direct",
    value: "direct/deep",
    disabled: true,
    detail: "Offline",
  },
];

describe("composer settings", () => {
  it("searches by provider and reports the full route without changing a controlled choice", async () => {
    const change = vi.fn<(value: string) => void>();
    render(
      <ComposerModel items={models} value={null} onValueChange={change} />
    );
    const trigger = screen.getByRole("combobox", { name: "Model" });
    fireEvent.click(trigger);
    const input = await screen.findByRole("searchbox");

    expect(screen.getByText("Direct")).not.toBeNull();
    expect(screen.getByText("Relay")).not.toBeNull();

    fireEvent.click(screen.getByText("Offline"));

    expect(change).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "relay" } });
    await waitFor(() => {
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });
    fireEvent.click(screen.getByRole("option"));

    expect(change).toHaveBeenCalledWith("relay/swift");
    expect(trigger.textContent).toBe("Choose a model");
  });

  it("reflects host updates without silently picking a replacement", () => {
    const change = vi.fn<(value: string) => void>();

    const { rerender } = render(
      <ComposerModel
        items={models}
        value="direct/swift"
        onValueChange={change}
      />
    );

    const trigger = screen.getByRole("combobox", { name: "Model" });

    expect(trigger.textContent).toBe("Swift");

    rerender(
      <ComposerModel
        items={models.slice(1)}
        value="direct/swift"
        onValueChange={change}
      />
    );

    expect(trigger.textContent).toBe("Choose a model");
    expect(change).not.toHaveBeenCalled();
  });

  it("exposes only the supplied effort levels and hides empty catalogs", async () => {
    const change = vi.fn<(value: string) => void>();

    const { rerender } = render(
      <ComposerReasoning
        items={[{ value: "high", label: "High" }]}
        value={null}
        onValueChange={change}
      />
    );

    fireEvent.click(screen.getByRole("combobox", { name: "Reasoning effort" }));
    fireEvent.click(await screen.findByRole("option", { name: "High" }));

    rerender(
      <>
        <ComposerModel items={[]} value={null} onValueChange={change} />
        <ComposerReasoning items={[]} value="high" onValueChange={change} />
      </>
    );

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(change).toHaveBeenCalledExactlyOnceWith("high");
  });
});
