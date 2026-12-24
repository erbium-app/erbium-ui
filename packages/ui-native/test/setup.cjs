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

// What Metro's transform appends to the app's stylesheet.
Uniwind.__reinit(styles, ["light", "dark"]);
