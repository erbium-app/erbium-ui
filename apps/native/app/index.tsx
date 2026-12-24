import { Avatar, AvatarFallback } from "@erbium/ui-native/components/avatar";
import { Badge } from "@erbium/ui-native/components/badge";
import { Bubble, BubbleContent } from "@erbium/ui-native/components/bubble";
import { Button } from "@erbium/ui-native/components/button";
import { Input } from "@erbium/ui-native/components/input";
import { LogoLoader } from "@erbium/ui-native/components/logo-loader";
import { Switch } from "@erbium/ui-native/components/switch";
import { router, Stack } from "expo-router";
import { ScrollView, View } from "react-native";

import { SectionCard } from "@/components/section-card";
import { renderSettingsMenu } from "@/components/settings-menu";
import { components } from "@/lib/examples";
import { showcases } from "@/lib/showcases";

const renderLogo = () => <LogoLoader className="size-7" label="Erbium UI" />;

const Home = () => (
  <ScrollView
    contentContainerClassName="gap-section p-4 pb-16"
    contentInsetAdjustmentBehavior="automatic"
  >
    <Stack.Screen
      options={{
        headerLeft: renderSettingsMenu,
        headerTitle: renderLogo,
        title: "Erbium UI",
      }}
    />
    <SectionCard
      count={components.length}
      description="Every component, one variant to a screen."
      onPress={() => {
        router.push("/components");
      }}
      title="Components"
    >
      <View className="flex-row items-center gap-group">
        <Button>Continue</Button>
        <Switch defaultChecked />
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      </View>
      <Input placeholder="Email" />
      <View className="flex-row gap-related">
        <Badge statusIcon variant="success">
          Paid
        </Badge>
        <Badge variant="tag-purple">Design</Badge>
        <Badge variant="outline">Draft</Badge>
      </View>
    </SectionCard>
    <SectionCard
      count={showcases.length}
      description="Whole screens built from the components."
      onPress={() => {
        router.push("/showcases");
      }}
      title="Showcases"
    >
      <View className="w-full gap-related">
        <Bubble variant="outline">
          <BubbleContent>How long is the flight?</BubbleContent>
        </Bubble>
        <Bubble align="end">
          <BubbleContent>About three hours.</BubbleContent>
        </Bubble>
      </View>
    </SectionCard>
  </ScrollView>
);

export default Home;
