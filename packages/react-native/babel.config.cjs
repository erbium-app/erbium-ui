/* Read by Jest only. The published build comes from `vp pack`. */
module.exports = {
  presets: [
    ["module:@react-native/babel-preset", { enableBabelRuntime: false }],
  ],
};
