// @vitest-environment node
import { useRef } from "react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { SelectionPopover, useDomSelectionSource } from "./index";

const Server = ({ children }: { children: ReactNode }) => {
  const container = useRef<HTMLElement>(null);
  const source = useDomSelectionSource(container);

  return (
    <SelectionPopover.Root source={source}>
      <SelectionPopover.View value="toolbar">
        <SelectionPopover.Portal>
          <SelectionPopover.Positioner>
            <SelectionPopover.Popup>{children}</SelectionPopover.Popup>
          </SelectionPopover.Positioner>
        </SelectionPopover.Portal>
      </SelectionPopover.View>
    </SelectionPopover.Root>
  );
};

describe("SelectionPopover on the server", () => {
  it("renders nothing until the page has a selection", () => {
    expect(renderToString(<Server>Quote</Server>)).toBe("");
  });
});
