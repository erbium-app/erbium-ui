import type { jest } from "@jest/globals";
import { View } from "react-native";

import type { Rect } from "#internal/position";

/*
 * Nothing is laid out under test. This gives views a place in the window by `testID`; a view
 * without one covers the screen.
 */

const screen: Rect = { height: 800, width: 400, x: 0, y: 0 };
let places: Record<string, Rect> = {};

interface MeasuredView {
  props: { testID?: string };
}

type OnMeasure = (x: number, y: number, width: number, height: number) => void;

const resetLayout = () => {
  places = {};

  // The preset puts one shared mock on the prototype of every view.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the preset replaces the method with a Jest mock; React Native's types describe the real one.
  const measureInWindow = View.prototype
    .measureInWindow as unknown as jest.Mock<
    (this: MeasuredView, callback: OnMeasure) => void
  >;

  measureInWindow.mockImplementation(function measure(callback) {
    const { height, width, x, y } = places[this.props.testID ?? ""] ?? screen;

    callback(x, y, width, height);
  });
};

/** Places views in the window for the rest of the test. */
const placeViews = (next: Record<string, Rect>) => {
  places = { ...places, ...next };
};

export { placeViews, resetLayout };
