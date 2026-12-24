import type { TextPartProps, ViewPartProps } from "#internal/part";
import { createRange } from "#internal/range";
import type {
  RangeRootProps,
  RangeState,
  RangeValueProps,
} from "#internal/range";

interface MeterRootProps extends RangeRootProps {
  value: number;
}

type MeterState = RangeState;

type MeterTrackProps = ViewPartProps<RangeState>;

type MeterIndicatorProps = ViewPartProps<RangeState>;

type MeterLabelProps = TextPartProps<RangeState>;

type MeterValueProps = RangeValueProps;

const parts = createRange("Meter", "meter");

const Root = (props: MeterRootProps) => <parts.Root {...props} />;

/** How much of something is used or reached. */
const Meter = {
  Indicator: parts.Indicator,
  Label: parts.Label,
  Track: parts.Track,
  Value: parts.Value,
  Root,
};

export { Meter };

export type {
  MeterIndicatorProps,
  MeterLabelProps,
  MeterRootProps,
  MeterState,
  MeterTrackProps,
  MeterValueProps,
};
