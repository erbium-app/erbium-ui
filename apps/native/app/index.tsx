import { Icon } from "@erbium/ui-native/components/icon";
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@erbium/ui-native/components/item";
import { router, Stack } from "expo-router";
import { ScrollView } from "react-native";

import { components } from "@/lib/examples";
import { renderSettingsMenu } from "@/lib/settings-menu";

const Home = () => (
  <ScrollView
    contentContainerClassName="p-4"
    contentInsetAdjustmentBehavior="automatic"
  >
    <Stack.Screen
      options={{ headerRight: renderSettingsMenu, title: "Erbium UI" }}
    />
    <ItemGroup className="gap-0">
      {components.map(({ name, title }) => (
        <Item
          key={name}
          onPress={() => {
            router.push({ params: { name }, pathname: "/components/[name]" });
          }}
          role="link"
          size="xs"
        >
          <ItemContent>
            <ItemTitle>{title}</ItemTitle>
          </ItemContent>
          <Icon
            className="text-muted-foreground rtl:rotate-180"
            name="chevron-right"
          />
        </Item>
      ))}
    </ItemGroup>
  </ScrollView>
);

export default Home;
