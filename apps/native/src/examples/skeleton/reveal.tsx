import { Button } from "@erbium/ui-native/components/button";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@erbium/ui-native/components/item";
import { Skeleton } from "@erbium/ui-native/components/skeleton";
import * as React from "react";
import { View } from "react-native";

const Example = () => {
  const [loading, setLoading] = React.useState(true);

  return (
    <View className="gap-group">
      <Item variant="card">
        <ItemContent aria-busy={loading}>
          <Skeleton loading={loading}>
            <ItemTitle>Ada Lovelace</ItemTitle>
          </Skeleton>
          <Skeleton loading={loading}>
            <ItemDescription>London, joined in May</ItemDescription>
          </Skeleton>
        </ItemContent>
      </Item>
      <Button
        className="self-center"
        onPress={() => {
          setLoading(!loading);
        }}
        variant="outline"
      >
        {loading ? "Show" : "Load again"}
      </Button>
    </View>
  );
};

export default Example;
