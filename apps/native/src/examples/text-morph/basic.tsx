import { Button } from "@erbium/ui-native/components/button";
import { TextMorph } from "@erbium/ui-native/components/text-morph";
import * as React from "react";
import { View } from "react-native";

const Example = () => {
  const [total, setTotal] = React.useState(1280);

  return (
    <View className="items-center gap-group">
      <TextMorph className="text-display" locale="en">
        {total}
      </TextMorph>
      <Button
        onPress={() => {
          setTotal((current) => current + 137);
        }}
        size="sm"
        variant="outline"
      >
        Add 137
      </Button>
    </View>
  );
};

export default Example;
