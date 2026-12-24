import "@/global.css";
import { fonts } from "@erbium-ui/fonts/native";
import { DirectionProvider } from "@erbium-ui/react-native/direction";
import { PortalProvider } from "@erbium-ui/react-native/portal";
import { Toaster } from "@erbium/ui-native/components/toast";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as React from "react";
import { I18nManager, View } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useResolveClassNames, useUniwind } from "uniwind";

import { renderThemeToggle } from "@/components/theme-toggle";

void SplashScreen.preventAutoHideAsync();

const App = () => {
  const insets = useSafeAreaInsets();
  const { theme } = useUniwind();
  const background = useResolveClassNames("bg-background");
  const foreground = useResolveClassNames("text-foreground font-sans-semibold");

  const isDark = theme === "dark";
  const base = isDark ? DarkTheme : DefaultTheme;
  const backgroundColor = String(background.backgroundColor);
  const text = String(foreground.color);

  return (
    <PortalProvider insets={insets}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {/* A page fades and slides over what is behind it: the navigator, which paints its own
          theme's background, and then the window, which is white. */}
      <View className="flex-1 bg-background">
        <ThemeProvider
          value={{
            ...base,
            colors: {
              ...base.colors,
              background: backgroundColor,
              card: backgroundColor,
              text,
            },
          }}
        >
          <Stack
            screenOptions={{
              animation: "ios_from_right",
              contentStyle: background,
              headerBackButtonDisplayMode: "minimal",
              headerRight: renderThemeToggle,
              headerShadowVisible: false,
              headerStyle: { backgroundColor },
              headerTintColor: text,
              headerTitleAlign: "center",
              headerTitleStyle: {
                fontFamily: foreground.fontFamily,
                fontSize: 16,
              },
            }}
          >
            {/* A second tap before a screen covers its link would push the same screen twice, and
                going back would then seem to do nothing. */}
            <Stack.Screen dangerouslySingular name="components/index" />
            <Stack.Screen dangerouslySingular name="components/[name]" />
            <Stack.Screen dangerouslySingular name="showcases/index" />
            <Stack.Screen dangerouslySingular name="showcases/[name]" />
          </Stack>
        </ThemeProvider>
      </View>
      <Toaster />
    </PortalProvider>
  );
};

const Layout = () => {
  const [loaded, error] = useFonts(fonts);
  const isReady = loaded || error !== null;

  React.useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  return isReady ? (
    <SafeAreaProvider>
      <DirectionProvider direction={I18nManager.isRTL ? "rtl" : "ltr"}>
        <App />
      </DirectionProvider>
    </SafeAreaProvider>
  ) : null;
};

export default Layout;
