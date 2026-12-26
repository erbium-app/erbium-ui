import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerChat, ComposerMessage } from "@erbium-ui/react/composer";
import type { PermissionRequest } from "@erbium-ui/react/streaming-response";
import { Composer } from "@erbium/ui/blocks/composer";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui/components/segmented-control";
import { toast } from "@erbium/ui/components/toast";
import { useMemo, useState } from "react";

import { simulateUpload } from "#uploading";

const permission: PermissionRequest = {
  action: "execute",
  id: "per_router",
  message: "It runs a command in acme/website.",
  resources: ["pnpm add @tanstack/react-router"],
  sessionID: "ses_showcase",
};

// What an OpenCode session reports in each state of a chat.
const chats = {
  Loading: { isHydrating: true, status: { type: "idle" } },
  Idle: { status: { type: "idle" } },
  Busy: { status: { type: "busy" } },
  Retry: {
    status: {
      attempt: 2,
      message: "Provider overloaded",
      next: 1_760_000_001_000,
      type: "retry",
    },
  },
  Asking: { permissions: [permission], status: { type: "busy" } },
  Reconnecting: { connection: "reconnecting", status: { type: "busy" } },
} satisfies Record<string, ComposerChat>;

type State = keyof typeof chats;

const say = (title: string) => () => {
  toast.add({ title });
};

export default function ComposerSubmitExample() {
  const [state, setState] = useState<State>("Idle");

  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const session = useComposerSession({
    queue,
    chat: {
      ...chats[state],
      stop: () => {
        setState("Idle");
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
