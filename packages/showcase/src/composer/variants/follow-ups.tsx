import {
  createComposerQueue,
  useComposerQueue,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { InputGroupButton } from "@erbium/ui/components/input-group";
import { useEffect, useMemo, useState } from "react";

export default function ComposerFollowUpsExample() {
  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const [replying, setReplying] = useState("");
  const busy = replying !== "";

  // The reply takes a while, unless it is stopped.
  useEffect(() => {
    const timer = setTimeout(
      () => {
        setReplying("");
      },
      replying === "" ? 0 : 6000
    );

    return () => {
      clearTimeout(timer);
    };
  }, [replying]);

  const send = ({ markdown }: ComposerMessage<unknown>) => {
    setReplying(markdown);
  };

  const stop = () => {
    setReplying("");
  };

  useComposerQueue(queue, {
    ready: !busy,
    send: async (message) => {
      await Promise.resolve();
      send(message);
    },
  });

  return (
    <div className="grid w-full max-w-lg gap-related">
      <output className="text-caption text-muted-foreground">
        {busy ? `Replying to “${replying}”` : "Ready"}
      </output>
      <Composer.Root
        scopeKey="follow-ups"
        label="Prompt"
        onSubmit={(message) => {
          if (busy) {
            queue.add(message);
          } else {
            send(message);
          }
        }}
      >
        <Composer.Queue queue={queue} onSendNow={stop} />
        <Composer.Frame>
          <Composer.Input placeholder="Ask, then ask again" />
          <Composer.Toolbar>
            {busy && (
              <InputGroupButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  queue.pause();
                  stop();
                }}
              >
                Stop
              </InputGroupButton>
            )}
            <Composer.Submit label={busy ? "Queue" : "Send"} />
          </Composer.Toolbar>
        </Composer.Frame>
        <Composer.Error />
      </Composer.Root>
    </div>
  );
}
