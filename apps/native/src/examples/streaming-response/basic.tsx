import {
  currentRow,
  replyScript,
  useSnapshotPlayer,
  settledReply,
} from "@erbium/showcase/scripted-session";
import { Button } from "@erbium/ui-native/components/button";
import {
  StreamingResponse,
  StreamingResponsePending,
} from "@erbium/ui-native/components/streaming-response";
import { View } from "react-native";

const reply = `## Two days in Lisbon

Start in **Alfama** and take [tram 28](https://www.carris.pt) up the hill.

1. Castle of São Jorge
2. Lunch near the *Miradouro*
3. The river at sunset

> Tickets cost less before noon.`;

const script = replyScript(reply);

const Example = () => {
  const { view, play, run } = useSnapshotPlayer();
  const row = currentRow(view);
  const isBusy = view.state === "working";

  return (
    <View className="min-h-96 w-full gap-section">
      {run === 0 ? <StreamingResponse {...settledReply(reply)} /> : null}
      {run > 0 &&
        (row ? (
          <StreamingResponse view={view} row={row} />
        ) : (
          <StreamingResponsePending view={view} />
        ))}
      <Button
        className="self-start"
        disabled={isBusy}
        onPress={() => {
          play(script);
        }}
        size="sm"
        variant="outline"
      >
        Ask again
      </Button>
    </View>
  );
};

export default Example;
