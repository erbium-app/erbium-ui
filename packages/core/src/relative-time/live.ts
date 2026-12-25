/*
 * Keeps relative times on screen current: the settings a provider passes down, one timer for every
 * text, and a snapshot that changes only when the text would read differently.
 */
import { getRelativeTime } from "./index";
import type {
  RelativeTimeInput,
  RelativeTimeOptions,
  RelativeTimeResult,
} from "./index";

/** What a provider shares, and every part and hook accepts. */
interface LiveTimeSettings extends Omit<RelativeTimeOptions, "now"> {
  date?: RelativeTimeInput | undefined;
}

type LiveTimeState = Omit<RelativeTimeResult, "nextChange">;

/** A part's own settings over the provider's, ignoring those left `undefined`. */
const mergeSettings = <Settings extends LiveTimeSettings>(
  inherited: Settings,
  own: Settings
): Settings => ({
  ...inherited,
  ...Object.fromEntries(
    Object.entries(own)
      .filter(([, value]) => value !== undefined)
      // By its time, so a `new Date()` written inline changes nothing.
      .map(([key, value]) => [
        key,
        value instanceof Date ? value.getTime() : value,
      ])
  ),
  labels:
    inherited.labels && own.labels
      ? { ...inherited.labels, ...own.labels }
      : (own.labels ?? inherited.labels),
});

interface Subscriber {
  due: number;
  /** When to wake next, in milliseconds since the epoch, or `null` for never. */
  getDue: () => number | null;
  notify: () => void;
}

/** A timer that fires a little early must not spin. */
const MIN_DELAY = 16;

type SubscribeClock = (
  getDue: () => number | null,
  notify: () => void
) => () => void;

/**
 * One timer for every relative time, asleep until the earliest one is due. `onResume` calls back
 * when the app is seen again, since timers slow down or stop while it is not.
 */
const createClock = (
  onResume: (catchUp: () => void) => () => void
): SubscribeClock => {
  const subscribers = new Set<Subscriber>();

  let timer: ReturnType<typeof setTimeout> | undefined;
  let timerDue = Number.POSITIVE_INFINITY;

  const sleep = () => {
    clearTimeout(timer);
    timerDue = Number.POSITIVE_INFINITY;
  };

  /** Sets the timer for `due`, unless it already wakes sooner. */
  const wakeBy = (due: number) => {
    if (due < timerDue) {
      sleep();
      timerDue = due;
      // oxlint-disable-next-line no-use-before-define -- waking and scheduling call each other.
      timer = setTimeout(wake, Math.max(due - Date.now(), MIN_DELAY));
    }
  };

  /** Updates the subscribers that are due, or all of them, then schedules the next wake. */
  const wake = (all = false) => {
    const now = Date.now();
    sleep();

    for (const subscriber of subscribers) {
      if (all || subscriber.due <= now) {
        subscriber.notify();
        subscriber.due = subscriber.getDue() ?? Number.POSITIVE_INFINITY;
      }

      wakeBy(subscriber.due);
    }
  };

  let stopResume: (() => void) | undefined;

  return (getDue, notify) => {
    const subscriber = {
      due: getDue() ?? Number.POSITIVE_INFINITY,
      getDue,
      notify,
    };

    if (subscribers.size === 0) {
      stopResume = onResume(() => {
        wake(true);
      });
    }

    subscribers.add(subscriber);
    wakeBy(subscriber.due);

    return () => {
      subscribers.delete(subscriber);

      if (subscribers.size === 0) {
        sleep();
        stopResume?.();
      }
    };
  };
};

const toState = ({
  nextChange: _nextChange,
  ...state
}: RelativeTimeResult): LiveTimeState => state;

/** The state a change of which re-renders. The rest is fixed by the settings. */
const visible = ["absolute", "tense", "text", "unit", "value"] as const;

/** For `useSyncExternalStore`: the same snapshot while nothing visible differs. */
const createLiveTime = (
  { date = "", ...options }: LiveTimeSettings,
  subscribeClock: SubscribeClock
) => {
  const read = () => getRelativeTime(date, options);
  let current: LiveTimeState | null = null;

  return {
    getSnapshot: () => {
      const result = read();

      if (!result) {
        return null;
      }

      if (!current || visible.some((key) => current?.[key] !== result[key])) {
        current = toState(result);
      }

      return current;
    },
    subscribe: (notify: () => void) =>
      subscribeClock(() => read()?.nextChange ?? null, notify),
  };
};

export { createClock, createLiveTime, mergeSettings };

export type { LiveTimeSettings, LiveTimeState };
