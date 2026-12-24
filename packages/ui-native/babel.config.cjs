/* Read by Jest only. Apps bundle these sources with their own Babel config. */
module.exports = {
  plugins: ["react-native-worklets/plugin"],
  presets: [
    ["module:@react-native/babel-preset", { enableBabelRuntime: false }],
  ],
};
