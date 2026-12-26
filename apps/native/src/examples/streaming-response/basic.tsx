import { Button } from "@erbium/ui-native/components/button";
import { StreamingResponse } from "@erbium/ui-native/components/streaming-response";
import type { SessionStatus } from "@erbium/ui-native/components/streaming-response";
import * as React from "react";
import { View } from "react-native";

const reply = `## Two days in Lisbon

Start in **Alfama** and take [tram 28](https://www.carris.pt) up the hill.

1. Castle of São Jorge
2. Lunch near the *Miradouro*
3. The river at sunset

> Tickets cost less before noon.`;

const Example = () => {
  const [length, setLength] = React.useState(reply.length);
  const [status, setStatus] = React.useState<SessionStatus>({ type: "idle" });
  const isBusy = status.type !== "idle";

  React.useEffect(() => {
    if (!isBusy) {
      return;
    }

    const timer = setTimeout(
      () => {
        setStatus(length >= reply.length ? { type: "idle" } : { type: "busy" });
        setLength((current) => Math.min(reply.length, current + 6));
      },
      length === 0 ? 900 : 40
    );

    return () => {
      clearTimeout(timer);
    };
  }, [isBusy, length, status]);

  return (
    <View className="min-h-96 w-full gap-section">
      <StreamingResponse status={status} text={reply.slice(0, length)} />
      <Button
        className="self-start"
        disabled={isBusy}
        onPress={() => {
          setLength(0);
          setStatus({ type: "busy" });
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
