import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerChat, ComposerMessage } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui/components/segmented-control";
import { toast } from "@erbium/ui/components/toast";
import { useMemo, useState } from "react";

import { simulateUpload } from "#uploading";

// What `useChat` reports in each state of a chat.
const chats = {
  Loading: { isHydrating: true, status: "ready" },
  Ready: { status: "ready" },
  Submitted: { status: "submitted" },
  Streaming: { status: "streaming" },
  Asking: { interrupts: [{ id: "router" }], status: "ready" },
  Failed: { status: "error" },
} satisfies Record<string, ComposerChat>;

type State = keyof typeof chats;

const say = (title: string) => () => {
  toast.add({ title });
};

export default function ComposerSubmitExample() {
  const [state, setState] = useState<State>("Ready");

  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const session = useComposerSession({
    queue,
    answer: say("Answered"),
    chat: {
      ...chats[state],
      stop: () => {
        setState("Ready");
      },
    },
    send: say("Sent"),
    steer: async () => {
      await Promise.resolve();
      toast.add({ title: "Steered" });

      return true;
    },
  });

  return (
    <div className="grid w-full max-w-lg gap-group">
      <SegmentedControl
        aria-label="What the chat is doing"
        render={
          <RadioGroup<State>
            value={state}
            onValueChange={(value) => {
              setState(value);
            }}
          />
        }
      >
        {Object.keys(chats).map((name) => (
          <SegmentedControlItem key={name} render={<Radio.Root value={name} />}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <Composer.Root
        scopeKey="submit"
        label="Prompt"
        className="grid gap-related"
        attachments={{ upload: simulateUpload }}
        session={session}
      >
        <Composer.Queue />
        <Composer.Frame>
          <Composer.Status />
          <Composer.DropOverlay />
          <Composer.Input placeholder="Write something, or leave it empty" />
          <Composer.Toolbar />
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>
    </div>
  );
}
