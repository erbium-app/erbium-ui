import {
  formatDateTime,
  getTextDirection,
  getTimeZoneName,
  getTimeZoneOffset,
  parseRelativeTimeDate,
  resolveLocale,
} from "@erbium/core/relative-time";
import type {
  RelativeTimeInput,
  RelativeTimeTense,
  RelativeTimeUnit,
  TextDirection,
} from "@erbium/core/relative-time";
import {
  createClock,
  createLiveTime,
  mergeSettings,
} from "@erbium/core/relative-time/live";
import type {
  LiveTimeSettings,
  LiveTimeState,
} from "@erbium/core/relative-time/live";
import * as React from "react";
import { AppState } from "react-native";

import { Part } from "#internal/part";
import type { StateValues, TextPartProps } from "#internal/part";

/** What a `Provider` shares, and every part and hook accepts. */
type RelativeTimeSettings = LiveTimeSettings;

/** How far a date is from now, in words. */
type RelativeTimeState = LiveTimeState;

const subscribeClock = createClock((catchUp) => {
  // Timers stop while the app is in the background.
  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      catchUp();
    }
  });

  return () => {
    subscription.remove();
  };
});

/** Pass it in `contexts` when the parts are inside a portal. */
const RelativeTimeContext = React.createContext<RelativeTimeSettings>({});

/** The merged settings, as the same object until one of them changes. */
const useSettings = (own: RelativeTimeSettings): RelativeTimeSettings => {
  const {
    date,
    dateFormat,
    format,
    formatStyle,
    labels,
    locale,
    maxUnits,
    nowThreshold,
    numeric,
    threshold,
    timeZone,
  } = mergeSettings(React.useContext(RelativeTimeContext), own);

  return React.useMemo(
    () => ({
      date,
      dateFormat,
      format,
      formatStyle,
      labels,
      locale,
      maxUnits,
      nowThreshold,
      numeric,
      threshold,
      timeZone,
    }),
    [
      date,
      dateFormat,
      format,
      formatStyle,
      labels,
      locale,
      maxUnits,
      nowThreshold,
      numeric,
      threshold,
      timeZone,
    ]
  );
};

interface RelativeTimeProviderProps extends RelativeTimeSettings {
  children?: React.ReactNode;
}

/** Shares settings with the parts and hooks inside it. Nested providers add up. No element. */
const Provider = ({ children, ...own }: RelativeTimeProviderProps) => (
  <RelativeTimeContext.Provider value={useSettings(own)}>
    {children}
  </RelativeTimeContext.Provider>
);

/**
 * The live description of how far a date is from now. Re-renders only when it reads differently.
 * `null` without a valid date.
 */
const useRelativeTime = (
  date?: RelativeTimeInput,
  options: Omit<RelativeTimeSettings, "date"> = {}
): RelativeTimeState | null => {
  const settings = useSettings({ ...options, date });

  const { getSnapshot, subscribe } = React.useMemo(
    () => createLiveTime(settings, subscribeClock),
    [settings]
  );

  return React.useSyncExternalStore(subscribe, getSnapshot);
};

interface RelativeTimeTextState extends StateValues {
  /** The writing direction of the text's language. */
  direction: TextDirection;
  locale: string;
  text: string;
}

interface RelativeTimeRootState extends RelativeTimeTextState {
  /** The text is a date: beyond `threshold`, or in a language without words for it. */
  absolute: boolean;
  tense: RelativeTimeTense;
  unit: RelativeTimeUnit;
  value: number;
}

type TimeTextProps<TState extends StateValues> = Omit<
  TextPartProps<TState>,
  "children"
> & {
  /** What to write instead of the text, or a function that builds it from the state. */
  children?: React.ReactNode | ((state: TState) => React.ReactNode);
};

/** The text of a state, read in its own language. */
const TimeText = <TState extends RelativeTimeTextState>({
  props: { children, ...props },
  state,
}: {
  props: TimeTextProps<TState>;
  state: TState;
}) => (
  <Part
    as="text"
    own={{
      accessibilityLanguage: state.locale,
      style: { writingDirection: state.direction },
    }}
    props={{
      ...props,
      children:
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- children are content or a function of the state, as in Base UI.
        typeof children === "function"
          ? children(state)
          : (children ?? state.text),
    }}
    state={state}
  />
);

type RelativeTimeRootProps = TimeTextProps<RelativeTimeRootState> &
  RelativeTimeSettings;

/** A live text such as "3 hours ago". Renders nothing without a valid date. */
const Root = ({
  date,
  dateFormat,
  format,
  formatStyle,
  labels,
  locale,
  maxUnits,
  nowThreshold,
  numeric,
  threshold,
  timeZone,
  ...props
}: RelativeTimeRootProps) => {
  const result = useRelativeTime(date, {
    dateFormat,
    format,
    formatStyle,
    labels,
    locale,
    maxUnits,
    nowThreshold,
    numeric,
    threshold,
    timeZone,
  });

  if (result === null) {
    return null;
  }

  const { date: _date, ...state } = result;

  return <TimeText<RelativeTimeRootState> props={props} state={state} />;
};

type RelativeTimeAbsoluteProps = TimeTextProps<RelativeTimeTextState> &
  Pick<RelativeTimeSettings, "date" | "dateFormat" | "locale" | "timeZone">;

/** The exact date and time. The provider's `dateFormat` does not apply to it. */
const Absolute = ({
  date,
  dateFormat,
  locale: ownLocale,
  timeZone: ownTimeZone,
  ...props
}: RelativeTimeAbsoluteProps) => {
  const settings = useSettings({
    date,
    locale: ownLocale,
    timeZone: ownTimeZone,
  });

  const parsed = parseRelativeTimeDate(settings.date);

  if (parsed === null) {
    return null;
  }

  const locale = resolveLocale(settings.locale);
  const { timeZone } = settings;

  return (
    <TimeText<RelativeTimeTextState>
      props={props}
      state={{
        direction: getTextDirection(locale),
        locale,
        text: formatDateTime(parsed, { dateFormat, locale, timeZone }),
      }}
    />
  );
};

type RelativeTimeZoneNameProps = TimeTextProps<RelativeTimeTextState> &
  Pick<Intl.DateTimeFormatOptions, "timeZoneName"> &
  Pick<RelativeTimeSettings, "date" | "locale" | "timeZone">;

/** The name of a zone at the date, such as "GMT+3:30". */
const TimeZoneName = ({
  date,
  locale: ownLocale,
  timeZone: ownTimeZone,
  timeZoneName,
  ...props
}: RelativeTimeZoneNameProps) => {
  const settings = useSettings({
    date,
    locale: ownLocale,
    timeZone: ownTimeZone,
  });

  const parsed = parseRelativeTimeDate(settings.date);

  if (parsed === null) {
    return null;
  }

  const locale = resolveLocale(settings.locale);
  const { timeZone } = settings;

  return (
    <TimeText<RelativeTimeTextState>
      props={props}
      state={{
        direction: getTextDirection(locale),
        locale,
        text: getTimeZoneName(parsed, { locale, timeZone, timeZoneName }),
      }}
    />
  );
};

/** Whether a zone, by default the device's, is as far from UTC at the date as one of `others`. */
const useTimeZoneMatch = (
  others: readonly string[],
  options: Pick<RelativeTimeSettings, "date" | "timeZone"> = {}
): boolean => {
  const { date, timeZone } = useSettings(options);
  const parsed = parseRelativeTimeDate(date);

  if (parsed === null) {
    return false;
  }

  const offset = getTimeZoneOffset(parsed, timeZone);

  return others.some((other) => getTimeZoneOffset(parsed, other) === offset);
};

/** How long ago or how far ahead a moment is, kept current. */
const RelativeTime = { Absolute, Provider, Root, TimeZoneName };

export { RelativeTime, RelativeTimeContext, useRelativeTime, useTimeZoneMatch };

export type {
  RelativeTimeAbsoluteProps,
  RelativeTimeProviderProps,
  RelativeTimeRootProps,
  RelativeTimeRootState,
  RelativeTimeSettings,
  RelativeTimeState,
  RelativeTimeTextState,
  RelativeTimeZoneNameProps,
};

export * from "@erbium/core/relative-time";
