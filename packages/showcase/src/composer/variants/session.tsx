import {
  createComposerQueue,
  useSessionComposer,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { Button } from "@erbium/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@erbium/ui/components/collapsible";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@erbium/ui/components/item";
import { Spinner } from "@erbium/ui/components/spinner";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { useMemo, useState } from "react";

import { useExampleRequests } from "#composer/examples/requests";
import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

const interactive = {
  steer: true,
  interrupt: true,
  questions: true,
  approvals: true,
  images: true,
  tools: true,
  streaming: true,
  resume: true,
  nativeFork: true,
  history: [],
  models: [],
};

const turn = {
  id: "t",
  sessionId: "s",
  commandId: "c",
  attemptId: "a",
  target: { agentId: "agent", hostId: "host", revision: 1 },
};

const tasks = [
  { name: "Read the router", done: true },
  { name: "Replace the loader", done: false },
  { name: "Run the tests", done: false },
];

const surfaceClassName = "rounded-lg border surface-panel p-panel-sm";

const Tasks = () => (
  <Collapsible className={surfaceClassName}>
    <CollapsibleTrigger className="flex w-full items-center gap-related text-control-sm">
      <Spinner size="sm" />
      Replace the loader
      <span className="ms-auto text-muted-foreground tabular-nums">1 / 3</span>
      <RotatingChevron />
    </CollapsibleTrigger>
    <CollapsibleContent>
      <ItemGroup>
        {tasks.map(({ name, done }) => (
          <Item key={name} size="xs">
            <Icon name={done ? "circle-check" : "clock-01"} />
            <ItemContent>
              <ItemTitle>{name}</ItemTitle>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
    </CollapsibleContent>
  </Collapsible>
);

const Changes = () => (
  <Item size="xs" className={surfaceClassName}>
    <ItemContent>
      <ItemTitle>
        3 files changed
        <span className="text-success tabular-nums">+42</span>
        <span className="text-error tabular-nums">−7</span>
      </ItemTitle>
    </ItemContent>
  </Item>
);

export default function ComposerSessionExample() {
  const [limited, setLimited] = useState(false);

  const capabilities = limited
    ? {
        ...interactive,
        steer: false,
        interrupt: false,
        questions: false,
        approvals: false,
        images: false,
      }
    : interactive;

  const { requests, ask, renderRequest } = useExampleRequests();

  const { chat, onAction } = useSimulatedChat();

  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const session = useSessionComposer({
    queue,
    capabilities,
    onAction,
    onError(error) {
      throw error;
    },
    view: {
      state: requests.length > 0 ? "waitingForPerson" : chat.state,
      questions: requests,
      turn,
    },
  });

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Button
        disabled={requests.length > 0 || chat.state === "working"}
        onClick={() => {
          setLimited(!limited);
        }}
      >
        {limited
          ? "Text harness · switch to interactive"
          : "Interactive harness · switch to text"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        className="justify-self-start"
        disabled={limited || requests.length > 0}
        onClick={() => {
          ask();
        }}
      >
        Ask for something
      </Button>
      <Composer.Root
        key={String(limited)}
        scopeKey="session"
        label="Follow-up"
        attachments={
          limited
            ? undefined
            : {
                upload: async (file, ctx) => {
                  await simulateUpload(file, ctx);

                  return {
                    fileId: crypto.randomUUID(),
                    bytes: file.size,
                    mediaType: file.type,
                  };
                },
              }
        }
        session={session}
      >
        <div className="grid gap-related">
          <Tasks />
          <Changes />
          <Composer.Queue />
          <Composer.Frame>
            <Composer.Status />
            <Composer.DropOverlay />
            <Composer.Requests
              requests={requests}
              renderRequest={renderRequest}
            >
              <Composer.Input placeholder="Add a follow-up" />
              <Composer.Toolbar />
            </Composer.Requests>
          </Composer.Frame>
          <Composer.FileErrors />
        </div>
      </Composer.Root>
    </div>
  );
}
