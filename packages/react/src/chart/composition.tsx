import {
  Grid,
  XAxis,
  YAxis,
  ChartTooltip,
  Band,
  Line,
  Area,
  SeriesBar,
} from "@bklit/ui";
import * as React from "react";

import { Cartesian } from "./cartesian";
import type { PlotSeries } from "./cartesian";
import type { ChartValue } from "./core";
import { ChartLegend } from "./parts";
import type { ChartFrameProps, ChartLegendProps } from "./parts";

interface ValueProps {
  value: string;
  label?: string;
}

interface Bounds {
  lower: string;
  upper: string;
  label?: string;
}

export interface ChartCompositionProps<
  I extends string,
> extends ChartFrameProps {
  data: readonly (Record<I, ChartValue> & Record<string, ChartValue | null>)[];
  index: I;
  children: React.ReactNode;
}

const Plot = ({ children }: { children: React.ReactNode }): React.ReactNode =>
  children;

const LineMark = ({ value }: ValueProps) => <Line dataKey={value} />;
const AreaMark = ({ value }: ValueProps) => <Area dataKey={value} />;
const BarMark = ({ value }: ValueProps) => <SeriesBar dataKey={value} />;

const Interval = ({ upper, lower, label }: Bounds) => (
  <Band lowerKey={lower} upperKey={upper} label={label} />
);

const Legend = (props: ChartLegendProps | { all?: undefined }) =>
  props.all === undefined ? null : <ChartLegend {...props} />;

/** Collect direct plot children before rendering so the legend and scales agree on the first frame. */
const readPlot = (children: React.ReactNode) => {
  const series: PlotSeries[] = [];
  const overlays: React.ReactNode[] = [];

  const guides = {
    grid: false,
    xAxis: false,
    yAxis: false,
    tooltip: false,
    legend: false,
  };

  let band: Bounds | undefined;

  const marks = new Map([
    [LineMark, "line" as const],
    [AreaMark, "area" as const],
    [BarMark, "bar" as const],
  ]);

  const visit = (child: React.ReactNode) => {
    if (Array.isArray(child)) {
      const parts: readonly React.ReactNode[] = child;

      for (const part of parts) {
        visit(part);
      }

      return;
    }

    if (!React.isValidElement(child)) {
      return;
    }

    if (
      (child.type === Plot || child.type === React.Fragment) &&
      React.isValidElement<{ children: React.ReactNode }>(child)
    ) {
      visit(child.props.children);

      return;
    }

    if (child.type === Interval && React.isValidElement<Bounds>(child)) {
      band = child.props;

      return;
    }

    for (const [part, mark] of marks) {
      if (child.type === part && React.isValidElement<ValueProps>(child)) {
        series.push({ mark, key: child.props.value, label: child.props.label });

        return;
      }
    }

    if (child.type === Grid) {
      guides.grid = true;
    } else if (child.type === XAxis) {
      guides.xAxis = true;
    } else if (child.type === YAxis) {
      guides.yAxis = true;
    } else if (child.type === ChartTooltip) {
      guides.tooltip = true;
    } else if (child.type === Legend) {
      guides.legend = true;
    } else {
      overlays.push(child);
    }
  };

  visit(children);

  return { series, band, guides, overlays };
};

const Root = <I extends string>(props: ChartCompositionProps<I>) => {
  const { series, band, guides, overlays } = readPlot(props.children);
  const fields = series.map((item) => item.key);

  if (band !== undefined) {
    fields.push(band.lower, band.upper);
  }

  for (const field of fields) {
    if (
      props.data.length > 0 &&
      !props.data.some((row) => Object.hasOwn(row, field))
    ) {
      throw new Error(`Chart field "${field}" is missing from every row.`);
    }
  }

  return (
    <Cartesian
      {...props}
      {...guides}
      kind="composed"
      series={series}
      band={band}
    >
      {overlays}
    </Cartesian>
  );
};

export const composition = {
  Root,
  Plot,
  Legend,
  Grid,
  XAxis,
  YAxis,
  Line: LineMark,
  Bar: BarMark,
  Area: AreaMark,
  Band: Interval,
  Tooltip: ChartTooltip,
};
