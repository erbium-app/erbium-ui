import { Icon } from "@erbium/ui-native/components/icon";
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui-native/components/item";
import { router, Stack } from "expo-router";
import * as React from "react";
import { ScrollView } from "react-native";

import { components } from "@/lib/examples";

const ComponentsScreen = () => (
  <ScrollView
    contentContainerClassName="p-4 pb-16"
    contentInsetAdjustmentBehavior="automatic"
  >
    <Stack.Screen options={{ title: "Components" }} />
    <ItemGroup variant="panel">
      {components.map(({ name, title }, index) => (
        <React.Fragment key={name}>
          {index === 0 ? null : <ItemSeparator />}
          <Item
            onPress={() => {
              router.push({ params: { name }, pathname: "/components/[name]" });
            }}
            role="link"
          >
            <ItemContent>
              <ItemTitle>{title}</ItemTitle>
            </ItemContent>
            <Icon
              className="text-muted-foreground rtl:rotate-180"
              name="chevron-right"
            />
          </Item>
        </React.Fragment>
      ))}
    </ItemGroup>
  </ScrollView>
);

export default ComponentsScreen;
