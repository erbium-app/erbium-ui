import { StreamingResponse } from "@erbium/ui-native/components/streaming-response";
import { View } from "react-native";

const Example = () => (
  <View className="w-full gap-section">
    <StreamingResponse status={{ type: "busy" }} />
    <StreamingResponse
      status={{ type: "busy" }}
      text="The **first** result is still arri"
    />
    <StreamingResponse
      connection="reconnecting"
      status={{ type: "busy" }}
      text="The first result"
    />
    <StreamingResponse
      error={{ message: "The connection was lost.", type: "ProviderError" }}
      status={{ type: "idle" }}
      text="The first result"
    />
  </View>
);

export default Example;
