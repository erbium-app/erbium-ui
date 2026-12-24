import {
  Empty,
  EmptyHeader,
  EmptyTitle,
} from "@erbium/ui-native/components/empty";
import { Stack, useLocalSearchParams } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { KeyboardAvoidingView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { showcases } from "@/lib/showcases";

const ShowcaseScreen = () => {
  const { name } = useLocalSearchParams<{ name: string }>();
  const showcase = showcases.find(({ id }) => id === name);
  const { bottom } = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="flex-1"
      keyboardVerticalOffset={useHeaderHeight()}
    >
      <Stack.Screen options={{ title: showcase?.title ?? "Showcase" }} />
      {showcase === undefined ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No such showcase</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <View className="flex-1" style={{ paddingBottom: bottom }}>
          <showcase.Component />
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

export default ShowcaseScreen;
