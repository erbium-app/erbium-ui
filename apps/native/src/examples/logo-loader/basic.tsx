import { Button } from "@erbium/ui-native/components/button";
import { LogoLoader } from "@erbium/ui-native/components/logo-loader";
import * as React from "react";
import { View } from "react-native";

const Example = () => {
  const [loading, setLoading] = React.useState(true);

  const toggle = () => {
    setLoading((current) => !current);
  };

  return (
    <View className="items-center gap-group">
      <LogoLoader className="size-16" label="Loading" loading={loading} />
      <Button onPress={toggle} variant="outline">
        {loading ? "Finish" : "Load"}
      </Button>
    </View>
  );
};

export default Example;
