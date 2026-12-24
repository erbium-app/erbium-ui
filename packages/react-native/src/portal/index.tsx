import * as React from "react";
import { StyleSheet, View } from "react-native";

import { DirectionProvider, useDirection } from "#direction/index";
import type { Insets } from "#internal/position";

import { createPortalStore } from "./portal-store";
import type { PortalStore } from "./portal-store";

const noInsets: Insets = { bottom: 0, left: 0, right: 0, top: 0 };
const StoreContext = React.createContext<PortalStore | null>(null);
const InsetsContext = React.createContext<Insets>(noInsets);

const hiddenProps = {
  accessibilityElementsHidden: true,
  "aria-hidden": true,
  importantForAccessibility: "no-hide-descendants",
} as const;

const useStore = () => {
  const store = React.useContext(StoreContext);

  if (store === null) {
    throw new Error(
      "Overlays need a <PortalProvider> near the root of the app. See https://ui.erbium.app/docs/native/primitives/portal"
    );
  }

  return store;
};

const useLayers = (store: PortalStore) =>
  React.useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );

const PortalHost = () => {
  const { layers, modalIndex } = useLayers(useStore());

  return layers.map(({ key, leaving, node, topmost }, index) => (
    <View
      key={key}
      // Without its own native view the layer could not turn touches away while it leaves.
      collapsable={false}
      pointerEvents={leaving ? "none" : "box-none"}
      style={StyleSheet.absoluteFill}
      {...(leaving || (index < modalIndex && !topmost) ? hiddenProps : null)}
    >
      {node}
    </View>
  ));
};

const PortalContent = ({ children }: { children?: React.ReactNode }) => {
  const { modalIndex } = useLayers(useStore());

  return (
    <View
      collapsable={false}
      style={styles.fill}
      {...(modalIndex === -1 ? null : hiddenProps)}
    >
      {children}
    </View>
  );
};

interface PortalProviderProps {
  children?: React.ReactNode;
  /** Edges popups keep clear of, such as the safe area. */
  insets?: Insets | undefined;
  /**
   * Wraps the layer that overlays render in. Pass `FullWindowOverlay` from `react-native-screens`
   * on iOS to put them above native modal screens.
   */
  overlay?: React.ComponentType<{ children?: React.ReactNode }> | undefined;
}

/**
 * Holds the app and, above it, everything the overlays render. While a modal overlay is open,
 * screen readers see only that overlay. Put a second provider inside a native modal screen, whose
 * content would otherwise cover the overlays it opens.
 */
const PortalProvider = ({
  children,
  insets = noInsets,
  overlay: Overlay = React.Fragment,
}: PortalProviderProps) => {
  const [store] = React.useState(() => createPortalStore());

  return (
    <StoreContext.Provider value={store}>
      <InsetsContext.Provider value={insets}>
        <View style={styles.fill}>
          <PortalContent>{children}</PortalContent>
          <Overlay>
            <PortalHost />
          </Overlay>
        </View>
      </InsetsContext.Provider>
    </StoreContext.Provider>
  );
};

/** A context whose value goes along into a portal. */
// oxlint-disable-next-line typescript/no-explicit-any -- a list of contexts of different types has no common value type.
type BridgedContext = React.Context<any>;

interface PortalProps {
  children?: React.ReactNode;
  /**
   * Contexts to carry into the portal. The content renders beside the app, not inside the
   * component that opened it, so it does not see providers in between unless they are listed.
   */
  contexts?: readonly BridgedContext[] | undefined;
  /** Hides everything below from screen readers. @default false */
  modal?: boolean | undefined;
  /** Keeps the content above every overlay, for notifications. @default false */
  topmost?: boolean | undefined;
}

/** Renders its children above the app, and above portals that opened earlier. */
const Portal = ({
  children,
  contexts = [],
  modal = false,
  topmost = false,
}: PortalProps) => {
  const store = useStore();
  const key = React.useId();
  const direction = useDirection();

  let content = children;

  for (const context of contexts) {
    // `use` may run in a loop, which lets the list change between renders.
    const value: unknown = React.use(context);
    content = <context.Provider value={value}>{content}</context.Provider>;
  }

  const node = (
    <DirectionProvider direction={direction}>
      <View
        collapsable={false}
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, { direction }]}
      >
        {content}
      </View>
    </DirectionProvider>
  );

  // Every render hands over new content, in the same commit, so controlled inputs keep up.
  React.useLayoutEffect(() => {
    store.mount(key, node, { modal, topmost });
  });

  React.useLayoutEffect(
    () => () => {
      store.unmount(key);
    },
    [store, key]
  );

  return null;
};

/** The edges popups keep clear of. */
const usePortalInsets = () => React.useContext(InsetsContext);

const styles = StyleSheet.create({ fill: { flex: 1 } });

export { Portal, PortalProvider, usePortalInsets };

export type { BridgedContext, PortalProps, PortalProviderProps };

export type { Insets } from "#internal/position";
