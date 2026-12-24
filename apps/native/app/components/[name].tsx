import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@erbium/ui-native/components/empty";
import { Text } from "@erbium/ui-native/components/text";
import { Stack, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { examples, titleOf } from "@/lib/examples";
import { renderSettingsMenu } from "@/lib/settings-menu";

const Examples = () => {
  const { name } = useLocalSearchParams<{ name: string }>();
  const variants = examples.get(name);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1"
    >
      <Stack.Screen
        options={{ headerRight: renderSettingsMenu, title: titleOf(name) }}
      />
      {variants === undefined ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No examples</EmptyTitle>
            <EmptyDescription>Add one in src/examples/{name}.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ScrollView
          contentContainerClassName="gap-section p-4 pb-16"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
        >
          {variants.map(({ Component, title }) => (
            <View className="gap-group" key={title}>
              <Text className="text-metadata text-muted-foreground">
                {title}
              </Text>
              <Component />
            </View>
          ))}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
};

export default Examples;
