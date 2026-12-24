import type { TextPartProps, ViewPartProps } from "#internal/part";
import { createRange } from "#internal/range";
import type {
  RangeRootProps,
  RangeState,
  RangeValueProps,
} from "#internal/range";

interface ProgressRootProps extends RangeRootProps {
  /** How far it is, or `null` while that is not known. */
  value: number | null;
}

type ProgressState = RangeState;

type ProgressTrackProps = ViewPartProps<RangeState>;

type ProgressIndicatorProps = ViewPartProps<RangeState>;

type ProgressLabelProps = TextPartProps<RangeState>;

type ProgressValueProps = RangeValueProps;

const parts = createRange("Progress", "progressbar");

const Root = (props: ProgressRootProps) => <parts.Root {...props} />;

/** How far along a task is. */
const Progress = {
  Indicator: parts.Indicator,
  Label: parts.Label,
  Track: parts.Track,
  Value: parts.Value,
  Root,
};

export { Progress };

export type {
  ProgressIndicatorProps,
  ProgressLabelProps,
  ProgressRootProps,
  ProgressState,
  ProgressTrackProps,
  ProgressValueProps,
};
