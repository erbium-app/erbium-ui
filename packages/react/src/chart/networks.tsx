import {
  SankeyChart as Sankey,
  SankeyLink,
  SankeyNode,
  SankeyTooltip,
  SunburstChart as Sunburst,
  SunburstSegment,
  SunburstCenter,
  SunburstLabels,
  SunburstBreadcrumb,
  useSunburstBreadcrumbItems,
  buildArcs,
  GanttChart as Gantt,
  GanttAxis,
  GanttBars,
  GanttGrid,
  GanttToday,
  GanttLabels,
  GanttDependencies,
  GanttTooltip,
  GanttWeekends,
  GlobeChart as Globe,
  GlobeFeature,
  GlobeGraticule,
  GlobeSphere,
  GlobeMarker,
  ChoroplethMarker,
  GlobeTooltip,
  GlobeZoomControls,
  GlobeViewToggle,
  ChoroplethChart as MapChart,
  ChoroplethFeatureComponent,
  ChoroplethGraticule,
  ChoroplethTooltip,
  ChoroplethDotGrid,
  HeatmapChart as Calendar,
  HeatmapCells,
  HeatmapXAxis,
  HeatmapYAxis,
  HeatmapTooltip,
  HeatmapLegend,
} from "@bklit/ui";
import type { ComponentProps } from "react";

import { ChartFrame } from "./parts";
import type { ChartBaseProps } from "./parts";

export interface SankeyChartProps extends ChartBaseProps {
  data: ComponentProps<typeof Sankey>["data"];
}

export const SankeyChart = (props: SankeyChartProps) => (
  <ChartFrame
    {...props}
    empty={props.data.nodes.length === 0}
    values={props.data.links.map((link) => ({
      label: `${props.data.nodes[link.source]?.name} → ${props.data.nodes[link.target]?.name}`,
      value: link.value,
    }))}
  >
    <Sankey data={props.data}>
      <SankeyLink />
      <SankeyNode />
      <SankeyTooltip />
    </Sankey>
  </ChartFrame>
);

export interface SunburstChartProps extends ChartBaseProps {
  data: ComponentProps<typeof Sunburst>["data"];
}

const Path = () => {
  const { items, zoomTo } = useSunburstBreadcrumbItems();

  return (
    <SunburstBreadcrumb>
      {items.map((item) => (
        <button
          type="button"
          disabled={item.isCurrent}
          key={item.id}
          onClick={() => {
            zoomTo(item.id);
          }}
        >
          {item.label}
        </button>
      ))}
    </SunburstBreadcrumb>
  );
};

export const SunburstChart = (props: SunburstChartProps) => {
  const { arcs } = buildArcs(props.data);

  return (
    <ChartFrame
      {...props}
      empty={arcs.length === 0}
      values={arcs.map((arc) => ({ label: arc.name, value: arc.value }))}
    >
      <Sunburst data={props.data}>
        {arcs.map((arc) => (
          <SunburstSegment key={arc.id} index={arc.arcIndex} />
        ))}
        <SunburstLabels />
        <SunburstCenter />
        <Path />
      </Sunburst>
    </ChartFrame>
  );
};

export interface GanttChartProps extends ChartBaseProps {
  data: readonly {
    id: string;
    name: string;
    start: string | Date;
    end: string | Date;
    progress?: number;
    dependencies?: string[];
  }[];
  scale?: "month" | "week";
}

export const GanttChart = (props: GanttChartProps) => (
  <ChartFrame
    {...props}
    empty={props.data.length === 0}
    values={props.data.map((task) => ({
      label: task.name,
      value: `${String(task.start)} – ${String(task.end)}`,
    }))}
  >
    <Gantt data={props.data} defaultScale={props.scale}>
      <GanttLabels />
      <GanttAxis position="top" />
      <GanttGrid />
      <GanttWeekends />
      <GanttToday />
      <GanttDependencies />
      <GanttBars />
      <GanttTooltip />
    </Gantt>
  </ChartFrame>
);

interface MapMarker {
  label: string;
  coordinates: [number, number];
  value?: number;
}

export interface GlobeChartProps extends ChartBaseProps {
  markers?: readonly MapMarker[];
  defaultView?: "flat" | "globe";
  data: ComponentProps<typeof Globe>["data"];
}

export const GlobeChart = (props: GlobeChartProps) => (
  <ChartFrame
    {...props}
    empty={props.data.features.length === 0}
    values={props.data.features.map((feature) => ({
      label: String(feature.properties?.name ?? feature.id),
      value: Number.isFinite(feature.properties?.value)
        ? Number(feature.properties?.value)
        : "—",
    }))}
  >
    <Globe data={props.data} defaultView={props.defaultView}>
      <GlobeSphere />
      <GlobeGraticule />
      <GlobeFeature />
      {props.markers?.map((item) => (
        <GlobeMarker key={item.label} {...item} />
      ))}
      <GlobeTooltip />
      <GlobeZoomControls />
      <GlobeViewToggle />
    </Globe>
  </ChartFrame>
);

export interface ChoroplethChartProps extends ChartBaseProps {
  data: ComponentProps<typeof MapChart>["data"];
  dots?: boolean;
  markers?: readonly MapMarker[];
}

export const ChoroplethChart = (props: ChoroplethChartProps) => {
  const maximum = Math.max(
    1,
    ...props.data.features.map((feature) =>
      Number(feature.properties.value ?? 0)
    )
  );

  return (
    <ChartFrame
      {...props}
      empty={props.data.features.length === 0}
      values={props.data.features.map((feature) => ({
        label: String(feature.properties?.name ?? feature.id),
        value: Number.isFinite(feature.properties?.value)
          ? Number(feature.properties?.value)
          : "—",
      }))}
    >
      <MapChart data={props.data}>
        <ChoroplethGraticule />
        {props.dots === true && <ChoroplethDotGrid />}
        <ChoroplethFeatureComponent
          getFeatureColor={(feature) =>
            `color-mix(in oklab,var(--chart-1) ${(100 * Number(feature.properties.value ?? 0)) / maximum}%,var(--muted))`
          }
        />
        {props.markers?.map((item) => (
          <ChoroplethMarker
            key={item.label}
            coordinates={item.coordinates}
            label={item.label}
          />
        ))}
        <ChoroplethTooltip />
      </MapChart>
    </ChartFrame>
  );
};

export interface CalendarHeatmapProps extends ChartBaseProps {
  data: readonly { date: Date; value: number }[];
}

export const CalendarHeatmap = (props: CalendarHeatmapProps) => {
  const weeks = new Map<number, { bin: number; date: Date; count: number }[]>();

  for (const { date, value } of props.data) {
    const day = date.getUTCDay();

    const sunday = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() - day
    );

    const bins = weeks.get(sunday) ?? [];
    bins.push({ date, bin: day, count: value });
    weeks.set(sunday, bins);
  }

  const columns = [...weeks]
    .toSorted(([a], [b]) => a - b)
    .map(([, bins], bin) => ({
      bin,
      bins: bins.toSorted((a, b) => a.bin - b.bin),
    }));

  return (
    <ChartFrame
      {...props}
      empty={columns.length === 0}
      values={props.data.map((item) => ({
        label: item.date.toISOString().slice(0, 10),
        value: item.value,
      }))}
    >
      <Calendar data={columns}>
        <HeatmapCells />
        <HeatmapXAxis />
        <HeatmapYAxis />
        <HeatmapTooltip />
        <HeatmapLegend />
      </Calendar>
    </ChartFrame>
  );
};
