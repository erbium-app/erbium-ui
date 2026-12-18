import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, it } from "vite-plus/test";

import { ButtonGroup } from "#components/button-group";
import { ToggleGroup, ToggleGroupItem } from "#components/toggle-group";
import { Toolbar, ToolbarButton } from "#components/toolbar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "#components/tooltip";

const tipped = (label: string, trigger: ReactElement) => (
  <Tooltip>
    <TooltipTrigger render={trigger} />
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

const groups = {
  "button group": (
    <ButtonGroup>
      {tipped("Bold tip", <button type="button">Bold</button>)}
      {tipped("Italic tip", <button type="button">Italic</button>)}
    </ButtonGroup>
  ),
  "toggle group": (
    <ToggleGroup>
      {tipped("Bold tip", <ToggleGroupItem value="bold">Bold</ToggleGroupItem>)}
      {tipped(
        "Italic tip",
        <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
      )}
    </ToggleGroup>
  ),
  toolbar: (
    <Toolbar>
      {tipped("Bold tip", <ToolbarButton>Bold</ToolbarButton>)}
      {tipped("Italic tip", <ToolbarButton>Italic</ToolbarButton>)}
    </Toolbar>
  ),
};

describe("tooltips under a root provider", () => {
  it.each(Object.entries(groups))(
    "%s waits once, then opens the neighbour at once",
    async (_name, group) => {
      const user = userEvent.setup();

      render(<TooltipProvider>{group}</TooltipProvider>);
      await user.hover(screen.getByRole("button", { name: "Bold" }));

      expect(screen.queryByText("Bold tip")).toBeNull();
      await expect(screen.findByText("Bold tip")).resolves.toBeDefined();

      await user.hover(screen.getByRole("button", { name: "Italic" }));

      expect(screen.getByText("Italic tip")).toBeDefined();
    }
  );
});
