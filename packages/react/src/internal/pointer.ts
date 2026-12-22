/**
 * Whether touch is the only way to point, as on a phone. A tablet with a trackpad or a laptop with
 * a touch screen also has a fine pointer, and most likely a hardware keyboard.
 */
const isTouchOnly = (view: Window | null) =>
  view !== null &&
  "matchMedia" in view &&
  view.matchMedia("(pointer: coarse)").matches &&
  !view.matchMedia("(any-pointer: fine)").matches;

export { isTouchOnly };
