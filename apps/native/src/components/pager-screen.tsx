import { Stack } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Pager } from "./pager";
import type { PageData } from "./pager";

/* The pages run under the navigation bar, so their content stands in the middle of the screen. */
const headerStyle = { backgroundColor: "transparent" };

interface PagerScreenProps {
  pages: readonly PageData[];
  title: string;
}

const PagerScreen = ({ pages, title }: PagerScreenProps) => (
  <>
    <Stack.Screen options={{ headerStyle, headerTransparent: true, title }} />
    <Pager
      bottomInset={useSafeAreaInsets().bottom}
      pages={pages}
      topInset={useHeaderHeight()}
    />
  </>
);

export { PagerScreen };
