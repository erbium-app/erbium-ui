import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import {
  Approval,
  ApprovalActions,
  ApprovalCommand,
  ApprovalDescription,
  ApprovalTitle,
} from "@erbium/ui/blocks/approval";
import { Composer } from "@erbium/ui/blocks/composer";
import { Button, ButtonShortcut } from "@erbium/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@erbium/ui/components/collapsible";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@erbium/ui/components/item";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@erbium/ui/components/questionnaire";
import { Spinner } from "@erbium/ui/components/spinner";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { useId, useMemo, useState } from "react";

import { useSimulatedChat } from "#simulated-chat";

interface Request {
  id: string;
  kind: "approval" | "question";
}

const pending: Request[] = [
  { id: "install", kind: "approval" },
  { id: "router", kind: "question" },
];

const tasks = [
  { name: "Read the router", done: true },
  { name: "Replace the loader", done: false },
  { name: "Run the tests", done: false },
];

const questions = [
  {
    choices: [{ value: "keep" }, { value: "replace" }],
    name: "loader",
    required: true,
  },
] as const;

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
    <ItemActions>
      <Button size="xs" variant="outline">
        Review
      </Button>
    </ItemActions>
  </Item>
);

const Install = ({ onAnswer }: { onAnswer: () => void }) => (
  <Approval>
    <ApprovalTitle>
      <Icon name="shield-alert" />
      Run a command?
    </ApprovalTitle>
    <ApprovalDescription>
      It installs a package in acme/website.
    </ApprovalDescription>
    <ApprovalCommand>pnpm add @tanstack/react-router</ApprovalCommand>
    <ApprovalActions>
      <Button size="sm" variant="ghost" hotkey="Escape" onClick={onAnswer}>
        Deny
        <ButtonShortcut />
      </Button>
      <Button
        size="sm"
        variant="outline"
        hotkey="Mod+Shift+Enter"
        onClick={onAnswer}
      >
        Always allow
        <ButtonShortcut />
      </Button>
      <Button size="sm" hotkey="Mod+Enter" onClick={onAnswer}>
        Allow once
        <ButtonShortcut />
      </Button>
    </ApprovalActions>
  </Approval>
);

const Loader = ({ onAnswer }: { onAnswer: () => void }) => {
  const titleId = useId();

  return (
    <Questionnaire
      defaultItem="loader"
      items={questions}
      shortcuts="numbers"
      onSubmit={(event) => {
        event.preventDefault();
        onAnswer();
      }}
    >
      <QuestionnaireItem name="loader" aria-labelledby={titleId}>
        <QuestionnaireTitle id={titleId} className="text-control">
          What should happen to the old loader?
        </QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="keep">
            Keep it for now
          </QuestionnaireChoice>
          <QuestionnaireChoice value="replace">Remove it</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnaireSubmit size="sm">Answer</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  );
};

export default function ComposerSessionExample() {
  const [requests, setRequests] = useState<readonly Request[]>([]);
  const { chat, send, steer } = useSimulatedChat();

  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const session = useComposerSession({
    queue,
    send,
    steer,
    // TanStack AI reports them as the chat's `interrupts`. What is written meanwhile is queued.
    chat: { ...chat, interrupts: requests },
  });

  const answer = (id: string) => {
    setRequests((current) => current.filter((request) => request.id !== id));
  };

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Button
        size="sm"
        variant="outline"
        className="justify-self-start"
        disabled={requests.length > 0}
        onClick={() => {
          setRequests(pending);
        }}
      >
        Ask for something
      </Button>
      <Composer.Root scopeKey="session" label="Follow-up" session={session}>
        <div className="grid gap-related">
          <Tasks />
          <Changes />
          <Composer.Queue />
          <Composer.Frame>
            <Composer.Status />
            <Composer.Requests
              requests={requests}
              renderRequest={({ id, kind }) => {
                const Request = kind === "approval" ? Install : Loader;

                return (
                  <Request
                    onAnswer={() => {
                      answer(id);
                    }}
                  />
                );
              }}
            >
              <Composer.Input placeholder="Add a follow-up" />
              <Composer.Toolbar>
                <Composer.Stop />
                <Composer.Submit />
              </Composer.Toolbar>
            </Composer.Requests>
          </Composer.Frame>
        </div>
      </Composer.Root>
    </div>
  );
}
