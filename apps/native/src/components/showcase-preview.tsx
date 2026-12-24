import { Button } from "@erbium/ui-native/components/button";
import { Text } from "@erbium/ui-native/components/text";
import { router } from "expo-router";
import { Pressable, useWindowDimensions, View } from "react-native";

import { titleOf } from "@/lib/examples";
import type { Showcase } from "@/lib/showcases";

/** The part of the screen's width and height the small screen takes. */
const scale = 0.45;

/** A showcase as a small live screen, with what it is made of. */
const ShowcasePreview = ({
  Component,
  components,
  description,
  id,
  title,
}: Showcase) => {
  const { height, width } = useWindowDimensions();

  return (
    <View className="items-center gap-group">
      <Pressable
        aria-label={`Open ${title}`}
        className="items-center justify-center overflow-hidden rounded-3xl surface-panel active:opacity-80"
        onPress={() => {
          router.push({
            params: { name: id },
            pathname: "/showcases/[name]",
          });
        }}
        role="link"
        style={{ height: height * scale, width: width * scale }}
      >
        <View
          accessibilityElementsHidden
          className="shrink-0 bg-background py-6"
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{ height, transform: [{ scale }], width }}
        >
          <Component />
        </View>
      </Pressable>
      <Text className="text-center text-muted-foreground">{description}</Text>
      <View className="flex-row flex-wrap justify-center gap-related">
        {components.map((name) => (
          <Button
            key={name}
            onPress={() => {
              router.push({ params: { name }, pathname: "/components/[name]" });
            }}
            role="link"
            size="xs"
            variant="secondary"
          >
            {titleOf(name)}
          </Button>
        ))}
      </View>
    </View>
  );
};

export { ShowcasePreview };
