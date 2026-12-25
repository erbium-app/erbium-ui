import { clamp } from "@erbium/core/number";
import * as React from "react";
import type { DimensionValue } from "react-native";

import { toAccessibilityRange } from "./accessibility-value";
import { createPartContext } from "./context";
import { Part } from "./part";
import type { TextPartProps, ViewPartProps, StateValues } from "./part";

interface RangeState extends StateValues {
  /** Whether the value has reached the maximum. */
  complete: boolean;
  /** Whether there is no value, for work of unknown length. */
  indeterminate: boolean;
}

interface RangeRootProps extends ViewPartProps<RangeState> {
  /** Options for the text of the value. By default it is a percentage of the range. */
  format?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  /** @default 100 */
  max?: number | undefined;
  /** @default 0 */
  min?: number | undefined;
}

type RangeValueProps = Omit<TextPartProps<RangeState>, "children"> & {
  /** Builds the text from the formatted value and the number. */
  children?:
    | ((formatted: string | null, value: number | null) => React.ReactNode)
    | null
    | undefined;
};

interface RangeContext {
  formatted: string | null;
  percent: number;
  setLabel: (label: string | null) => void;
  state: RangeState;
  value: number | null;
}

/** The parts `Progress` and `Meter` share. They differ in meaning, so also in role and in name. */
const createRange = (name: string, role: "progressbar" | "meter") => {
  const [Context, useRange] = createPartContext<RangeContext>(`${name}.Root`);

  const Root = ({
    format,
    locale,
    max = 100,
    min = 0,
    value,
    ...props
  }: RangeRootProps & { value: number | null }) => {
    const [label, setLabel] = React.useState<string | null>(null);

    const bounded =
      value === null || !Number.isFinite(value) ? null : clamp(value, min, max);

    const percent =
      bounded === null || max === min
        ? 0
        : ((bounded - min) / (max - min)) * 100;

    const formatted =
      value === null || bounded === null
        ? null
        : new Intl.NumberFormat(locale, format ?? { style: "percent" }).format(
            format === undefined ? percent / 100 : value
          );

    const context = {
      state: { complete: bounded === max, indeterminate: bounded === null },
      formatted,
      percent,
      setLabel,
      value,
    };

    return (
      <Context.Provider value={context}>
        <Part
          as="view"
          own={{
            "aria-busy": bounded === null ? true : undefined,
            "aria-label": label ?? undefined,
            accessibilityValue:
              bounded === null
                ? undefined
                : toAccessibilityRange(bounded, min, max, formatted ?? ""),
            accessible: true,
            role,
          }}
          props={props}
          state={context.state}
        />
      </Context.Provider>
    );
  };

  const Track = (props: ViewPartProps<RangeState>) => (
    <Part as="view" props={props} state={useRange(`${name}.Track`).state} />
  );

  /** The filled part of the track. Without a value it sets no width, so a style can animate it. */
  const Indicator = (props: ViewPartProps<RangeState>) => {
    const { percent, state } = useRange(`${name}.Indicator`);
    const width: DimensionValue = `${percent}%`;

    return (
      <Part
        as="view"
        own={state.indeterminate ? {} : { style: { width } }}
        props={props}
        state={state}
      />
    );
  };

  /** The name. Screen readers read it with the bar. */
  const Label = (props: TextPartProps<RangeState>) => {
    const { setLabel, state } = useRange(`${name}.Label`);
    const { children } = props;

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- only plain text can name the bar; other content is named by the consumer.
    const text = typeof children === "string" ? children : null;

    React.useLayoutEffect(() => {
      setLabel(text);

      return () => {
        setLabel(null);
      };
    }, [setLabel, text]);

    return <Part as="text" props={props} state={state} />;
  };

  const Value = ({ children, ...props }: RangeValueProps) => {
    const { formatted, state, value } = useRange(`${name}.Value`);

    return (
      <Part
        as="text"
        props={{
          ...props,
          children: children ? children(formatted, value) : formatted,
        }}
        state={state}
      />
    );
  };

  return { Indicator, Label, Root, Track, Value };
};

export { createRange };

export type { RangeRootProps, RangeState, RangeValueProps };
