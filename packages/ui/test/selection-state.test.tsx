import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
} from "#components/menu";

describe("selection state", () => {
  it("paints checked menu checkbox items without check indicators", async () => {
    render(
      <Menu defaultOpen>
        <MenuContent>
          <MenuList>
            <MenuCheckboxItem checked>Show details</MenuCheckboxItem>
          </MenuList>
        </MenuContent>
      </Menu>
    );

    const checkbox = await screen.findByRole("menuitemcheckbox", {
      name: "Show details",
    });

    expect(Object.hasOwn(checkbox.dataset, "checked")).toBeTruthy();
    expect(checkbox.className).toContain("data-[checked]:bg-accent-pressed");
    expect(checkbox.querySelector("svg")).toBeNull();
  });

  it("paints the checked radio item without a check indicator", async () => {
    render(
      <Menu defaultOpen>
        <MenuContent>
          <MenuList>
            <MenuRadioGroup value="dark">
              <MenuRadioItem value="dark">Dark</MenuRadioItem>
              <MenuRadioItem value="light">Light</MenuRadioItem>
            </MenuRadioGroup>
          </MenuList>
        </MenuContent>
      </Menu>
    );

    const checkedRadio = await screen.findByRole("menuitemradio", {
      name: "Dark",
    });

    const uncheckedRadio = screen.getByRole("menuitemradio", { name: "Light" });

    expect(Object.hasOwn(checkedRadio.dataset, "checked")).toBeTruthy();
    expect(Object.hasOwn(uncheckedRadio.dataset, "unchecked")).toBeTruthy();
    expect(checkedRadio.className).toContain(
      "data-[checked]:bg-accent-pressed"
    );
    expect(checkedRadio.querySelector("svg")).toBeNull();
  });
});
