import "@/global.css";
import { fonts } from "@erbium-ui/fonts/native";
import { DirectionProvider } from "@erbium-ui/react-native/direction";
import { PortalProvider } from "@erbium-ui/react-native/portal";
import { Toaster } from "@erbium/ui-native/components/toast";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as React from "react";
import { I18nManager } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useResolveClassNames, useUniwind } from "uniwind";

void SplashScreen.preventAutoHideAsync();

const App = () => {
  const insets = useSafeAreaInsets();
  const { theme } = useUniwind();
  const background = useResolveClassNames("bg-background");
  const foreground = useResolveClassNames("text-foreground font-sans-semibold");

  return (
    <PortalProvider insets={insets}>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          contentStyle: background,
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: String(background.backgroundColor),
          },
          headerTintColor: String(foreground.color),
          headerTitleStyle: { fontFamily: foreground.fontFamily, fontSize: 16 },
        }}
      />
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
