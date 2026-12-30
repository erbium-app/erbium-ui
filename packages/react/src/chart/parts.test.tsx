import { render, screen, fireEvent } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, describe, it } from "vite-plus/test";

import { Chart, useChartSeries } from "./index";

const Example = ({ cancel = false }) => {
  const state = useChartSeries([{ key: "orders" }, { key: "sales" }], {
    onHiddenSeriesChange: (_, details) => {
      if (cancel) {
        details.cancel();
      }
    },
  });

  return (
    <Chart.Frame ariaLabel="Orders">
      <Chart.Legend {...state} />
      <p>{state.visible.map((item) => item.color).join(",")}</p>
    </Chart.Frame>
  );
};

describe("chart", () => {
  it("keeps colors stable when a legend item is hidden", () => {
    render(<Example />);
    fireEvent.click(screen.getByRole("button", { name: "orders" }));

    expect(screen.getByText("var(--chart-2, currentColor)")).toBeDefined();
  });

  it("can cancel a legend press", () => {
    render(<Example cancel />);
    const trigger = screen.getByRole("button", { name: "orders" });
    fireEvent.click(trigger);

    expect(trigger.getAttribute("aria-pressed")).toBe("true");
  });

  it("names the plot on the server", () => {
    expect(renderToString(<Example />)).toContain('aria-label="Orders"');
  });
});
