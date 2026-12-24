import * as React from "react";
import { I18nManager } from "react-native";

import type { Direction } from "#internal/position";

const DirectionContext = React.createContext<Direction | null>(null);

interface DirectionProviderProps {
  children?: React.ReactNode;
  /** The reading direction of everything below. */
  direction?: Direction | undefined;
}

/**
 * Sets the reading direction for the primitives below it. It renders no element, so set the
 * `direction` style on the view that holds the content too.
 */
const DirectionProvider = ({
  children,
  direction = "ltr",
}: DirectionProviderProps) => (
  <DirectionContext.Provider value={direction}>
    {children}
  </DirectionContext.Provider>
);

/** The reading direction in force: the nearest provider's, or the device's. */
const useDirection = (): Direction => {
  const direction = React.useContext(DirectionContext);

  return direction ?? (I18nManager.isRTL ? "rtl" : "ltr");
};

export { DirectionProvider, useDirection };

export type { Direction, DirectionProviderProps };
