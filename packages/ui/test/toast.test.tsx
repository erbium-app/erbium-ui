import { render } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Dialog, DialogPanel, DialogTitle } from "#components/dialog";
import { Toaster } from "#components/toast";

const layer = (slot: string) => {
  const element = document.querySelector(`[data-slot="${slot}"]`);

  return Number(
    element?.className.match(/\bz-(?<index>\d+)\b/u)?.groups?.index
  );
};

describe(Toaster, () => {
  it("keeps the toast viewport above a dialog opened later", () => {
    render(<Toaster />);
    render(
      <Dialog defaultOpen>
        <DialogPanel>
          <DialogTitle>Pair device</DialogTitle>
        </DialogPanel>
      </Dialog>
    );

    const toast = layer("toast-viewport");

    expect(toast).toBeGreaterThan(layer("dialog-overlay"));
    expect(toast).toBeGreaterThan(layer("dialog-viewport"));
  });
});
