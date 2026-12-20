import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Switch, SwitchStartIcon, SwitchThumb } from "#components/switch";

describe(Switch, () => {
  it("renders its thumb, or the parts composed in its place", () => {
    const { rerender } = render(<Switch aria-label="Sound" />);
    const control = screen.getByRole("switch", { name: "Sound" });

    expect(control.querySelectorAll('[data-slot="switch-thumb"]')).toHaveLength(
      1
    );

    rerender(
      <Switch aria-label="Sound">
        <SwitchStartIcon>on</SwitchStartIcon>
        <SwitchThumb>knob</SwitchThumb>
      </Switch>
    );

    expect(control.querySelectorAll('[data-slot="switch-thumb"]')).toHaveLength(
      1
    );
    expect(control.textContent).toBe("onknob");
  });
});
