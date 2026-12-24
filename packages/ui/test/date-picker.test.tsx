import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { DatePicker, DatePickerTrigger } from "#components/date-picker";

describe(DatePickerTrigger, () => {
  it("uses the shared compact trigger geometry when small", () => {
    render(
      <DatePicker>
        <DatePickerTrigger aria-label="Date" size="sm" />
      </DatePicker>
    );

    const trigger = screen.getByRole("button", { name: "Date" });

    expect(trigger.className).toContain("control-size-sm");
    expect(trigger.className).toContain("rounded-button-xs");
    expect(trigger.className).toContain(
      "[&_svg:not([class*='size-'])]:size-control-icon-sm"
    );
  });
});
