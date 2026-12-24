import {
  Easing,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";

/*
 * The web's motion tokens as Reanimated animations. All of them follow the system's reduced motion
 * setting, which is Reanimated's default.
 */
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

const motion = {
  backdropIn: FadeIn.duration(150),
  backdropOut: FadeOut.duration(100),
  markIn: ZoomIn.duration(180).easing(easeOut),
  markOut: ZoomOut.duration(120),
  popupIn: ZoomIn.duration(150)
    .easing(easeOut)
    .withInitialValues({
      // oxlint-disable-next-line typescript/no-deprecated -- the flat replacement is newer than the oldest Reanimated this supports.
      transform: [{ scale: 0.95 }],
    }),
  popupOut: FadeOut.duration(100),
  revealIn: FadeIn.duration(180).easing(easeOut),
  slide: { duration: 200, easing: easeOut },
};

export { motion };
