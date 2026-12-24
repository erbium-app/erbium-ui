import * as React from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import type { ListRenderItem, FlatList } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

import { PageRail } from "./page-rail";
import { TableOfContents } from "./table-of-contents";

/** The height the rail and the button of the table of contents need above the bottom inset. */
const controlsHeight = 96;

interface PageData {
  Component: React.ComponentType;
  id: string;
  title: string;
}

interface PageProps {
  children: React.ReactNode;
  height: number;
  index: number;
  padding: number;
  position: SharedValue<number>;
}

/** One screen with its content in the middle. It scrolls only when the content is taller. */
const Page = ({ children, height, index, padding, position }: PageProps) => {
  const reducedMotion = useReducedMotion();
  const [viewport, setViewport] = React.useState(0);
  const [content, setContent] = React.useState(0);

  // Neighbours fade out half-way, so two pages never show over each other's edges.
  const style = useAnimatedStyle(() => {
    const distance = Math.abs(position.value - index);

    return {
      opacity: interpolate(distance, [0, 0.5], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          scale: reducedMotion
            ? 1
            : interpolate(distance, [0, 0.5], [1, 0.9], Extrapolation.CLAMP),
        },
      ],
    };
  });

  return (
    <Animated.View style={[{ height }, style]}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow justify-center px-6"
          // The same room at both ends keeps the content in the middle of the screen.
          contentContainerStyle={{ paddingVertical: padding }}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          onContentSizeChange={(_, next) => {
            setContent(next);
          }}
          onLayout={({ nativeEvent }) => {
            setViewport(nativeEvent.layout.height);
          }}
          // At rest it leaves every swipe to the pager. A rounding error is not overflow.
          scrollEnabled={content > viewport + 1}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};

interface PagerProps {
  bottomInset: number;
  pages: readonly PageData[];
  /** What covers the top of the screen: the status bar and the navigation bar. */
  topInset: number;
}

const keyOf = ({ id }: PageData) => id;

/** Screens one above the other, with a rail and a table of contents to find one's way. */
const Pager = ({ bottomInset, pages, topInset }: PagerProps) => {
  const { height } = useWindowDimensions();
  const list = React.useRef<FlatList<PageData>>(null);
  const offset = useSharedValue(0);
  const position = useDerivedValue(() => offset.value / height);
  const padding = Math.max(topInset, bottomInset + controlsHeight);
  const titles = pages.map(({ title }) => title);

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.y;
  });

  const renderItem: ListRenderItem<PageData> = ({
    index,
    item: { Component },
  }) => (
    <Page height={height} index={index} padding={padding} position={position}>
      <Component />
    </Page>
  );

  return (
    <View className="flex-1">
      <Animated.FlatList
        data={pages}
        decelerationRate="fast"
        disableIntervalMomentum
        getItemLayout={(_, index) => ({
          index,
          length: height,
          offset: height * index,
        })}
        keyboardShouldPersistTaps="handled"
        keyExtractor={keyOf}
        onScroll={onScroll}
        ref={list}
        renderItem={renderItem}
        scrollEnabled={pages.length > 1}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
      />
      <PageRail bottom={bottomInset + 36} position={position} titles={titles} />
      {pages.length > 1 ? (
        <TableOfContents
          bottom={bottomInset + 24}
          getCurrent={() => Math.round(offset.value / height)}
          onSelect={(index) => {
            list.current?.scrollToIndex({ animated: false, index });
          }}
          titles={titles}
        />
      ) : null}
    </View>
  );
};

export { Pager };

export type { PageData };
