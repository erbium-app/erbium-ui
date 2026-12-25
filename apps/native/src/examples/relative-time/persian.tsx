import {
  RelativeTime,
  RelativeTimeAbsolute,
  RelativeTimeProvider,
} from "@erbium/ui-native/components/relative-time";
import * as React from "react";
import { View } from "react-native";

const labels = {
  future: (duration: string) => `${duration} دیگر`,
  now: "همین حالا",
  past: (duration: string) => `${duration} پیش`,
};

const day = 86_400_000;

const Example = () => {
  const [now] = React.useState(Date.now);

  return (
    <RelativeTimeProvider labels={labels} locale="fa-IR">
      <View className="items-center gap-related">
        <RelativeTime date={now} />
        <RelativeTime date={now - 70 * day} />
        <RelativeTime date={now + 4 * day} />
        <RelativeTimeAbsolute date={now} dateFormat={{ dateStyle: "long" }} />
      </View>
    </RelativeTimeProvider>
  );
};

export default Example;
