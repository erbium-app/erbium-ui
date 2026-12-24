import * as React from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Platform,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import type { GestureResponderEvent } from "react-native";

import { createPartContext } from "#internal/context";
import { joinSentences } from "#internal/join-sentences";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
  StateValues,
} from "#internal/part";
import { Portal as PortalPrimitive, usePortalInsets } from "#portal/index";
import type { PortalProps } from "#portal/index";

import { createToastManager } from "./toast-manager";
import type { ToastManager, ToastObject } from "./toast-manager";

type SwipeDirection = "up" | "down" | "left" | "right";

interface ToastState extends StateValues {
  /** Whether newer toasts than the limit allows push this one out of view. */
  limited: boolean;
  type: string | null;
}

interface ToastProviderProps {
  children?: React.ReactNode;
  /** How many toasts show at once. Older ones wait out of view. @default 3 */
  limit?: number | undefined;
  /** Milliseconds until a toast closes. `0` keeps toasts. @default 5000 */
  timeout?: number | undefined;
  /** A manager made with `createToastManager`, to show toasts from outside React. */
  toastManager?: ToastManager | undefined;
}

interface ToastContext {
  limit: number;
  manager: ToastManager;
  timeout: number;
  toasts: readonly ToastObject[];
}

const [Context, useToasts] = createPartContext<ToastContext>("Toast.Provider");

const [ToastItemContext, useToast] = createPartContext<{
  state: ToastState;
  toast: ToastObject;
}>("Toast.Root");

/** Holds the toasts of the app. */
const Provider = ({
  children,
  limit = 3,
  timeout = 5000,
  toastManager,
}: ToastProviderProps) => {
  const [own] = React.useState(createToastManager);
  const manager = toastManager ?? own;

  const toasts = React.useSyncExternalStore(
    manager.subscribe,
    manager.getSnapshot,
    manager.getSnapshot
  );

  const context = React.useMemo(
    () => ({ limit, manager, timeout, toasts }),
    [limit, manager, timeout, toasts]
  );

  return <Context.Provider value={context}>{children}</Context.Provider>;
};

/** Shows, updates and closes toasts, and lists those on screen. */
const useToastManager = () => {
  const { manager, toasts } = useToasts("useToastManager");
  const { add, close, promise, update } = manager;

  return { add, close, promise, toasts, update };
};

type ToastPortalProps = Omit<PortalProps, "modal" | "topmost">;

/** Renders the toasts above every overlay, where screen readers always reach them. */
const Portal = ({ contexts = [], ...props }: ToastPortalProps) => (
  <PortalPrimitive contexts={[Context, ...contexts]} topmost {...props} />
);

type ToastViewportProps = ViewPartProps;

/** The area toasts stack in: the screen, less its insets. Touches beside a toast go through. */
const Viewport = (props: ToastViewportProps) => {
  const insets = usePortalInsets();

  return (
    <Part
      as="view"
      own={{
        pointerEvents: "box-none",
        style: [
          StyleSheet.absoluteFill,
          {
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingTop: insets.top,
          },
        ],
      }}
      props={props}
      state={{}}
    />
  );
};

const signs = { down: 1, left: -1, right: 1, up: -1 } as const;
const swipeSlop = 8;
const dismissDistance = 48;
const dismissVelocity = 0.5;

const directionOf = (dx: number, dy: number): SwipeDirection => {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? "right" : "left";
  }

  return dy > 0 ? "down" : "up";
};

/** Counts a toast's time down, and holds it while the toast is touched or the app is away. */
const useCountdown = (
  duration: number,
  revision: number,
  held: boolean,
  onEnd: () => void
) => {
  const [active, setActive] = React.useState(
    () => AppState.currentState !== "background"
  );

  const remaining = React.useRef(duration);
  const end = React.useEffectEvent(onEnd);

  React.useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setActive(state === "active");
    });

    return () => {
      subscription.remove();
    };
  }, []);

  React.useEffect(() => {
    remaining.current = duration;
  }, [duration, revision]);

  React.useEffect(() => {
    if (duration <= 0 || held || !active) {
      return;
    }

    const started = Date.now();
    const timer = setTimeout(end, remaining.current);

    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [active, duration, held, revision]);
};

interface ToastRootProps extends ViewPartProps<ToastState> {
  /** Where a swipe dismisses the toast. @default ["up", "left", "right"] */
  swipeDirection?: SwipeDirection | readonly SwipeDirection[] | undefined;
  toast: ToastObject;
}

const defaultDirections: readonly SwipeDirection[] = ["up", "left", "right"];

/** One toast. It closes after its time or on a swipe, and is announced when it appears. */
const Root = ({
  swipeDirection = defaultDirections,
  toast,
  ...props
}: ToastRootProps) => {
  const { limit, manager, timeout, toasts } = useToasts("Toast.Root");
  const screen = useWindowDimensions();
  const [offset] = React.useState(() => new Animated.ValueXY());
  const [held, setHeld] = React.useState(false);
  const start = React.useRef({ time: 0, x: 0, y: 0 });
  const index = toasts.findIndex(({ id }) => id === toast.id);
  const limited = index !== -1 && index < toasts.length - limit;
  const type = toast.type ?? null;

  // A question needs an answer, and one out of view has not been seen yet.
  const duration = toast.timeout ?? (toast.actionProps ? 0 : timeout);

  useCountdown(duration, toast.revision, held || limited, () => {
    manager.close(toast.id, "timeout");
  });

  const message = joinSentences(
    [toast.title, toast.description].map((part) =>
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- only plain text can be announced.
      typeof part === "string" ? part : null
    )
  );

  // Android reads the live region. iOS has none, so the message is announced.
  React.useEffect(() => {
    if (Platform.OS === "ios" && message !== "") {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  const directions = new Set([swipeDirection].flat());

  const moveOf = ({ nativeEvent }: GestureResponderEvent) => {
    const dx = nativeEvent.pageX - start.current.x;
    const dy = nativeEvent.pageY - start.current.y;
    const direction = directionOf(dx, dy);
    const horizontal = direction === "left" || direction === "right";

    return {
      allowed: directions.has(direction),
      distance: Math.abs(horizontal ? dx : dy),
      x: horizontal ? dx : 0,
      y: horizontal ? 0 : dy,
      direction,
      horizontal,
    };
  };

  const settle = () => {
    setHeld(false);

    Animated.spring(offset, {
      bounciness: 0,
      toValue: { x: 0, y: 0 },
      useNativeDriver: true,
    }).start();
  };

  const context = React.useMemo(
    () => ({ state: { limited, type }, toast }),
    [limited, toast, type]
  );

  return (
    <ToastItemContext.Provider value={context}>
      <Animated.View
        onMoveShouldSetResponder={(event) => {
          const move = moveOf(event);

          return move.allowed && move.distance > swipeSlop;
        }}
        onResponderGrant={() => {
          setHeld(true);
        }}
        onResponderMove={(event) => {
          const { allowed, x, y } = moveOf(event);
          offset.setValue(allowed ? { x, y } : { x: 0, y: 0 });
        }}
        onResponderRelease={(event) => {
          const { allowed, direction, distance, horizontal } = moveOf(event);

          const elapsed = Math.max(
            1,
            event.nativeEvent.timestamp - start.current.time
          );

          if (
            !allowed ||
            (distance < dismissDistance && distance / elapsed < dismissVelocity)
          ) {
            settle();

            return;
          }

          const away =
            signs[direction] * (horizontal ? screen.width : screen.height / 2);

          Animated.timing(offset, {
            duration: 160,
            toValue: horizontal ? { x: away, y: 0 } : { x: 0, y: away },
            useNativeDriver: true,
          }).start(() => {
            manager.close(toast.id, "swipe");
          });
        }}
        onResponderTerminate={settle}
        // Notes where the touch began without claiming it, so buttons inside still work.
        onStartShouldSetResponderCapture={({ nativeEvent }) => {
          start.current = {
            time: nativeEvent.timestamp,
            x: nativeEvent.pageX,
            y: nativeEvent.pageY,
          };

          return false;
        }}
        pointerEvents={limited ? "none" : "box-none"}
        style={{ transform: offset.getTranslateTransform() }}
      >
        <Part
          as="view"
          own={{
            accessibilityLiveRegion: "polite",
            onAccessibilityEscape: () => {
              manager.close(toast.id, "close-press");
            },
            role: "alert",
            ...(limited
              ? { "aria-hidden": true, style: { display: "none" } }
              : null),
          }}
          props={props}
          state={context.state}
        />
      </Animated.View>
    </ToastItemContext.Provider>
  );
};

type ToastTitleProps = TextPartProps<ToastState>;

type ToastDescriptionProps = TextPartProps<ToastState>;

type ToastActionProps = PressablePartProps<ToastState>;

type ToastCloseProps = PressablePartProps<ToastState>;

const Title = (props: ToastTitleProps) => {
  const { state, toast } = useToast("Toast.Title");
  const children = props.children ?? toast.title;

  return children === undefined || children === null ? null : (
    <Part as="text" props={{ ...props, children }} state={state} />
  );
};

const Description = (props: ToastDescriptionProps) => {
  const { state, toast } = useToast("Toast.Description");
  const children = props.children ?? toast.description;

  return children === undefined || children === null ? null : (
    <Part as="text" props={{ ...props, children }} state={state} />
  );
};

/** The toast's button. It renders when the toast has `actionProps` or it has children. */
const Action = (props: ToastActionProps) => {
  const { state, toast } = useToast("Toast.Action");
  const children = props.children ?? toast.actionProps?.children;

  return children === undefined || children === null ? null : (
    <Part
      as="pressable"
      own={{ onPress: toast.actionProps?.onPress, role: "button" }}
      props={{ ...props, children }}
      state={state}
    />
  );
};

const Close = (props: ToastCloseProps) => {
  const { manager } = useToasts("Toast.Close");
  const { state, toast } = useToast("Toast.Close");

  return (
    <Part
      as="pressable"
      own={{
        onPress: () => {
          manager.close(toast.id, "close-press");
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** Short messages that come and go over the app. */
const Toast = {
  Action,
  Close,
  Description,
  Portal,
  Provider,
  Root,
  Title,
  Viewport,
};

export { Toast, useToastManager };

export { createToastManager } from "./toast-manager";

export type {
  SwipeDirection,
  ToastActionProps,
  ToastCloseProps,
  ToastDescriptionProps,
  ToastPortalProps,
  ToastProviderProps,
  ToastRootProps,
  ToastState,
  ToastTitleProps,
  ToastViewportProps,
};

export type {
  ToastCloseReason,
  ToastManager,
  ToastObject,
  ToastOptions,
  ToastPromiseOptions,
} from "./toast-manager";
