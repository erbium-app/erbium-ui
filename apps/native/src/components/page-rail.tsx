import { useDirection } from "@erbium-ui/react-native/direction";
import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

interface PageMarkProps {
  index: number;
  /** How far the pager has scrolled, in pages. */
  position: SharedValue<number>;
  title: string;
}

/** One page's line in the rail. It is longest, and carries its title, while its page is in view. */
const PageMark = ({ index, position, title }: PageMarkProps) => {
  const isRTL = useDirection() === "rtl";

  const line = useAnimatedStyle(() => {
    const distance = Math.abs(position.value - index);

    return {
      opacity: interpolate(
        distance,
        [0, 1, 2],
        [1, 0.5, 0.2],
        Extrapolation.CLAMP
      ),
      transform: [
        {
          scaleX: interpolate(
            distance,
            [0, 1, 2],
            [2, 1.4, 1],
            Extrapolation.CLAMP
          ),
        },
      ],
    };
  });

  const label = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(position.value - index),
      [0, 0.5],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  return (
    <View className="h-1.5 flex-row items-center">
      <Animated.View
        style={[{ transformOrigin: isRTL ? "right" : "left" }, line]}
      >
        <View className="h-0.5 w-3 bg-foreground" />
      </Animated.View>
      <View className="absolute inset-s-9 inset-e-0">
        <Animated.View style={label}>
          <Text
            className="text-body text-foreground"
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
          >
            {title}
          </Text>
        </Animated.View>
      </View>
    </View>
  );
};

interface PageRailProps {
  bottom: number;
  position: SharedValue<number>;
  titles: readonly string[];
}

/** Shows which page is in view. The table of contents says the same to screen readers. */
const PageRail = ({ bottom, position, titles }: PageRailProps) => (
  <View
    accessibilityElementsHidden
    className="absolute inset-s-6 inset-e-22"
    importantForAccessibility="no-hide-descendants"
    pointerEvents="none"
    style={{ bottom }}
  >
    {titles.map((title, index) => (
      <PageMark index={index} key={title} position={position} title={title} />
    ))}
  </View>
);

export { PageRail };
