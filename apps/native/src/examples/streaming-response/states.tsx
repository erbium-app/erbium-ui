import { StreamingResponse } from "@erbium/ui-native/components/streaming-response";
import { View } from "react-native";

const Example = () => (
  <View className="w-full gap-section">
    <StreamingResponse status="submitted" />
    <StreamingResponse
      status="streaming"
      text="The **first** result is still arri"
    />
    <StreamingResponse
      error="The connection was lost."
      status="error"
      text="The first result"
    />
  </View>
);

export default Example;
