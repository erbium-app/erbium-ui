import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, it, expect, vi } from "vite-plus/test";

import { Chart } from "./index";

const data = [
  { day: "Sun", low: 1, high: 5, orders: 3 },
  { day: "Mon", low: 2, high: 6, orders: null },
];

const plot = (
  <Chart.Root ariaLabel="Orders by day" data={data} index="day">
    <Chart.Plot>
      <Chart.Grid />
      <Chart.Band lower="low" upper="high" />
      <Chart.Line value="orders" label="Orders" />
      <Chart.XAxis />
      <Chart.YAxis />
      <Chart.Tooltip />
    </Chart.Plot>
    <Chart.Legend />
  </Chart.Root>
);

describe("chart composition", () => {
  it("exposes legend labels and gaps on the server", () => {
    const html = renderToString(plot);

    expect(html).toContain("Orders by day");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("—");
  });

  it("reports misspelled field names", () => {
    expect(() =>
      renderToString(
        <Chart.Root ariaLabel="Unknown" data={data} index="day">
          <Chart.Line value="missing" />
        </Chart.Root>
      )
    ).toThrow("missing");
  });

  it("can restore the final hidden series", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly observe = vi.fn<() => void>();
        readonly disconnect = vi.fn<() => void>();
        readonly unobserve = vi.fn<() => void>();
      }
    );

    try {
      render(plot);
      const trigger = screen.getByRole("button", { name: "Orders" });
      fireEvent.click(trigger);

      expect(screen.getByText("No data to show.")).toBeDefined();

      fireEvent.click(trigger);

      expect(screen.queryByText("No data to show.")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
