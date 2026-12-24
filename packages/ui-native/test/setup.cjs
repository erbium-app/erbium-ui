const { Uniwind } = require("uniwind");

const styles = require("../node_modules/.cache/erbium/styles.cjs");

jest.mock("react-native-worklets", () =>
  jest.requireActual("react-native-worklets/src/mock")
);

// Sets up a native module that is not there; Reanimated's mock imports it all the same.
jest.mock("react-native-reanimated/src/initializers", () => ({
  initializeReanimatedModule: () => {},
}));

jest.mock("react-native-reanimated", () =>
  jest.requireActual("react-native-reanimated/mock")
);

// The sheet is native. This one is at its height at once, and says so as the real one does.
jest.mock("@swmansion/react-native-bottom-sheet", () => {
  const React = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");

  const BottomSheet = ({ children, index, onSettle, surface, ...props }) => {
    React.useEffect(() => {
      onSettle?.(index);
      // oxlint-disable-next-line react-hooks/exhaustive-deps -- it settles once for each height.
    }, [index]);

    return React.createElement(
      View,
      { ...props, index, testID: "erbium-sheet" },
      surface,
      children
    );
  };

  return { BottomSheet };
});

// What Metro's transform appends to the app's stylesheet.
Uniwind.__reinit(styles, ["light", "dark"]);
