import {
  RelativeTime,
  RelativeTimeProvider,
} from "@erbium/ui-native/components/relative-time";
import * as React from "react";
import { View } from "react-native";

const hour = 3_600_000;

const Example = () => {
  const [now] = React.useState(Date.now);

  return (
    <RelativeTimeProvider locale="en">
      <View className="items-center gap-related">
        <RelativeTime date={now} />
        <RelativeTime date={now - 3 * hour} />
        <RelativeTime date={now - 24 * hour} />
        <RelativeTime date={now + 50 * hour} maxUnits={2} />
      </View>
    </RelativeTimeProvider>
  );
};

export default Example;
