import { Toggle } from "@base-ui/react/toggle";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { createChangeDetails } from "#internal/change-details";
import type { ChangeDetails } from "#internal/change-details";
import { useControlledState } from "#internal/use-controlled-state";

import { resolveChartSeries } from "./core";
import type { ChartFormat, ChartSeries, ResolvedChartSeries } from "./core";

type ChartStyle = React.CSSProperties & Record<`--chart-${string}`, string>;

export interface ChartBaseProps {
  ref?: React.Ref<HTMLElement>;
  render?: useRender.ComponentProps<"figure", { empty: boolean }>["render"];
  ariaLabel: string;
  height?: number;
  initialWidth?: number;
  className?: string;
  "data-slot"?: string;
  format?: ChartFormat;
  locale?: string;
  emptyMessage?: React.ReactNode;
}

export interface ChartFrameProps extends ChartBaseProps {
  tooltip?: boolean;
  legend?: boolean;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (
    keys: string[],
    details: ChangeDetails<"legend-press">
  ) => void;
}

export const useChartSeries = <K extends string>(
  series: readonly ChartSeries<K>[],
  options: Partial<ChartFrameProps> = {}
) => {
  const [hidden, setHidden] = useControlledState<readonly string[]>(
    options.hiddenSeries,
    options.defaultHiddenSeries ?? []
  );

  const all = resolveChartSeries(series);
  const excluded = new Set(hidden);
  const visible = all.filter((item) => !excluded.has(item.key));

  const toggle = (key: string, event: Event | undefined) => {
    const next = excluded.has(key)
      ? hidden.filter((k) => k !== key)
      : [...hidden, key];

    const details = createChangeDetails("legend-press", event);
    options.onHiddenSeriesChange?.(next, details);

    if (!details.isCanceled) {
      setHidden(next);
    }
  };

  return { all, visible, hidden, toggle };
};

export interface ChartLegendProps {
  all: readonly ResolvedChartSeries[];
  hidden: readonly string[];
  toggle: (key: string, event: Event | undefined) => void;
}

export const ChartLegend = ({ all, hidden, toggle }: ChartLegendProps) => {
  const excluded = new Set(hidden);

  return (
    <div data-chart-legend="">
      {all.map(({ key, label, color }) => {
        const swatch: ChartStyle = { "--chart-swatch": color };

        return (
          <Toggle
            key={key}
            pressed={!excluded.has(key)}
            onPressedChange={(_, details) => {
              toggle(key, details.event);
            }}
          >
            <span aria-hidden style={swatch} />
            {label}
          </Toggle>
        );
      })}
    </div>
  );
};

export type ChartRootProps = ChartFrameProps & {
  children: React.ReactNode;
  empty?: boolean;
  state?: ChartLegendProps;
  summary?: React.ReactNode;
  values?: readonly { label: string; value: React.ReactNode }[];
};

export const ChartFrame = (props: ChartRootProps) => {
  const {
    ariaLabel,
    children,
    empty = false,
    emptyMessage = "No data to show.",
    state,
    legend,
    height = 260,
    summary,
  } = props;

  const plot: ChartStyle = { "--chart-height": `${height}px` };

  const counts = new Map<string, number>();

  const fallback = props.values?.map(({ label, value }) => {
    const occurrence = counts.get(label) ?? 0;
    counts.set(label, occurrence + 1);

    return (
      <li key={`${label}-${occurrence}`}>
        {label} {value}
      </li>
    );
  });

  const description =
    summary ?? (fallback === undefined ? undefined : <ul>{fallback}</ul>);

  return useRender({
    defaultTagName: "figure",
    render: props.render,
    ref: props.ref,
    state: { empty },
    props: {
      "aria-label": ariaLabel,
      "data-slot": props["data-slot"],
      className: props.className,
      children: (
        <>
          {state && (legend ?? state.all.length > 1) && (
            <ChartLegend {...state} />
          )}
          <div data-chart-plot="" style={plot}>
            {empty ? <output>{emptyMessage}</output> : children}
          </div>
          {!empty && description !== undefined && (
            <details data-chart-values="">
              <summary>{ariaLabel}</summary>
              {description}
            </details>
          )}
        </>
      ),
    },
  });
};
