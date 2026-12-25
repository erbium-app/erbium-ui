import { RelativeTimeCard } from "@erbium/ui-native/components/relative-time";
import * as React from "react";
import { View } from "react-native";

const Example = () => {
  const [now] = React.useState(Date.now);

  return (
    <View className="self-center">
      <RelativeTimeCard date={now - 3 * 3_600_000} locale="en" />
    </View>
  );
};

export default Example;
