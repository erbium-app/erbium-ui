import { PortalProvider } from "@erbium-ui/react-native/portal";
import { jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet } from "react-native";
import type { TextStyle, ViewStyle } from "react-native";
import { Uniwind } from "uniwind";

/** Renders in what an app has at its root. */
const renderApp = async (element: ReactElement) =>
  await render(element, { wrapper: PortalProvider });

/** Lets timers and the promises behind them run. */
const wait = async (milliseconds: number) => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(milliseconds);
  });
};

/** Changes the theme, as the system or a setting does. */
const changeTheme = async (theme: "light" | "dark") => {
  await act(async () => {
    Uniwind.setTheme(theme);
    await Promise.resolve();
  });
};

interface Styled {
  props: { [name: string]: unknown };
}

/** The style a phone gives the element, from its classes and `style` together. */
const styleOf = (element: Styled) =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the test renderer types props as unknown; every element passed here takes a style.
  StyleSheet.flatten(element.props.style as ViewStyle & TextStyle) ?? {};

export { changeTheme, renderApp, styleOf, wait };
