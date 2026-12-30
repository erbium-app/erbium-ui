import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Chart } from "#charts/chart";
import { HeatmapChart } from "#charts/heatmap-chart";
import { LineChart } from "#charts/line-chart";

const data = [
  { day: "Monday", hour: "Noon", count: 0 },
  { day: "Tuesday", hour: "Noon", count: 7 },
];

describe("chart surfaces", () => {
  it("exposes the actual heatmap value on keyboard focus", async () => {
    const user = userEvent.setup();
    render(
      <HeatmapChart
        ariaLabel="Orders"
        data={data}
        x="hour"
        y="day"
        value="count"
      />
    );
    await user.tab();
    const popup = await screen.findByText("Monday · Noon · 0");

    expect(popup.textContent).toContain("Monday · Noon · 0");
    expect(Object.hasOwn(popup.dataset, "chartPopup")).toBe(true);

    await user.keyboard("{Escape}");

    expect(screen.queryByText("Monday · Noon · 0")).toBeNull();
  });

  it("honors disabled heatmap popups and legend", () => {
    render(
      <HeatmapChart
        ariaLabel="Orders"
        data={data}
        x="hour"
        y="day"
        value="count"
        tooltip={false}
        legend={false}
      />
    );

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("caption")).toBeNull();
  });

  it("keeps the styled slot when replacing the root", () => {
    const html = renderToString(
      <LineChart
        render={<section />}
        ariaLabel="Orders"
        data={data}
        index="day"
        series={[{ key: "count" }]}
      />
    );

    expect(html).toContain("<section");
    expect(html).toContain('data-slot="line-chart"');
    expect(html).toContain("erbium-chart");
  });

  it("shares the series contract between the frame and styled parts", () => {
    const html = renderToString(
      <Chart.Root ariaLabel="Orders" data={data} index="day">
        <Chart.Plot>
          <Chart.Line value="count" label="Orders" />
        </Chart.Plot>
        <Chart.Legend />
      </Chart.Root>
    );

    expect(html).toContain('data-slot="chart"');
    expect(html).toContain('aria-pressed="true"');
  });
});
