import { currentRow, responseStates } from "@erbium/showcase/scripted-session";
import {
  StreamingResponse,
  StreamingResponsePending,
} from "@erbium/ui-native/components/streaming-response";
import { View } from "react-native";

const Example = () => (
  <View className="w-full gap-section">
    {responseStates.map((view) => {
      const row = currentRow(view);
      const key = view.end?.uncertain === true ? "uncertain" : view.state;

      return row ? (
        <StreamingResponse key={key} view={view} row={row} />
      ) : (
        <StreamingResponsePending key="pending" view={view} />
      );
    })}
  </View>
);

export default Example;
