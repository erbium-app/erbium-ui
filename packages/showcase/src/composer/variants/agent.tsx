import {
  createComposerQueue,
  useComposerActions,
  useComposerQueue,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { InputGroupButton } from "@erbium/ui/components/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@erbium/ui/components/item";
import { Link } from "@erbium/ui/components/link";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { Toggle } from "@erbium/ui/components/toggle";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui/components/toggle-group";
import { useComposerShortcut } from "@erbium/ui/lib/use-composer-shortcut";
import { useEffect, useMemo, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { simulateUpload } from "#uploading";

type IconName = ComponentProps<typeof Icon>["name"];

interface Settings {
  machine: string;
  workspace: string;
  branch: string;
  project: string;
  model: string;
  effort: string;
  mode: string;
}

const machines: { name: string; icon: IconName }[] = [
  { name: "MacBook Pro", icon: "laptop" },
  { name: "Mac mini", icon: "computer" },
];

const remotes: { name: string; icon: IconName }[] = [
  { name: "Build server", icon: "server-stack-01" },
  { name: "Cloud sandbox", icon: "cloud" },
];

const workspaces = ["acme/website", "acme/api", "acme/mobile"];

const branches = ["main", "New worktree"];

const projects = ["Launch", "Billing"];

const starters = ["Fix the failing tests", "Review the last commit"];

const models = ["Large 3", "Medium 3", "Small 3"];

const efforts = ["Low", "Medium", "High"];

const modes = ["Ask first", "Accept edits", "Plan", "Full access"];

const context = { used: 82_000, limit: 200_000 };

const initial: Settings = {
  machine: "Mac mini",
  workspace: "acme/website",
  branch: "main",
  project: "",
  model: "Medium 3",
  effort: "Low",
  mode: "Ask first",
};

interface ChoiceProps {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}

const Choices = ({ label, options, value, onChange }: ChoiceProps) => (
  <MenuRadioGroup
    value={value}
    onValueChange={(next) => {
      onChange(String(next));
    }}
  >
    <MenuLabel>{label}</MenuLabel>
    {options.map((option) => (
      <MenuRadioItem key={option} value={option}>
        {option}
      </MenuRadioItem>
    ))}
  </MenuRadioGroup>
);

const Picker = ({
  children,
  extra,
  ...choice
}: ChoiceProps & {
  children?: ReactNode;
  extra?: ReactNode;
}) => (
  <Menu>
    <MenuTrigger
      render={<Button size="sm" variant="ghost" />}
      aria-label={`${choice.label}: ${choice.value || "none"}`}
    >
      {children}
      {choice.value || choice.label}
      <RotatingChevron />
    </MenuTrigger>
    <MenuContent side="top" align="start">
      <MenuList>
        <Choices {...choice} />
        {extra}
      </MenuList>
    </MenuContent>
  </Menu>
);

const ModeShortcut = ({ onNext }: { onNext: () => void }) => {
  useComposerShortcut("Alt+M", () => {
    onNext();

    return true;
  });

  return null;
};

const Destinations = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (machine: string) => void;
}) => {
  const remote = remotes.find(({ name }) => name === value);
  const shown = remote ? [...machines, remote] : machines;

  return (
    <div className="flex items-start gap-related">
      <ToggleGroup
        className="min-w-0 flex-wrap"
        size="sm"
        aria-label="Where it runs"
        value={[value]}
        onValueChange={([next]) => {
          if (next !== undefined) {
            onChange(next);
          }
        }}
      >
        <ToggleGroupItem value="Chat">
          <Icon name="message-square" />
          Chat
        </ToggleGroupItem>
        {shown.map(({ name, icon }) => (
          <ToggleGroupItem key={name} value={name}>
            <Icon name={icon} />
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Menu>
        <MenuTrigger
          render={<Button size="icon-sm" variant="ghost" />}
          aria-label="More places"
          className="shrink-0"
        >
          <Icon name="more-horizontal" />
        </MenuTrigger>
        <MenuContent align="start">
          <MenuList>
            <MenuGroup>
              <MenuLabel>Remote</MenuLabel>
              {remotes.map(({ name, icon }) => (
                <MenuItem
                  key={name}
                  onClick={() => {
                    onChange(name);
                  }}
                >
                  <Icon name={icon} />
                  {name}
                </MenuItem>
              ))}
            </MenuGroup>
          </MenuList>
        </MenuContent>
      </Menu>
    </div>
  );
};

/** Fills the draft and leaves sending to the reader. */
const Starters = () => {
  const { focus, insertText } = useComposerActions();

  return (
    <div className="flex flex-wrap gap-related pt-2">
      {starters.map((starter) => (
        <Button
          key={starter}
          className="rounded-full"
          size="sm"
          variant="outline"
          onClick={() => {
            insertText(starter);
            focus();
          }}
        >
          {starter}
        </Button>
      ))}
    </div>
  );
};

/** Speech goes in the draft once it is final. */
const Dictate = ({
  listening,
  onChange,
}: {
  listening: boolean;
  onChange: (listening: boolean) => void;
}) => {
  const { insertText } = useComposerActions();

  return (
    <Toggle
      size="icon-sm"
      aria-label="Dictate"
      pressed={listening}
      onPressedChange={(next) => {
        onChange(next);

        if (!next) {
          insertText("Update the changelog. ");
        }
      }}
    >
      <Icon name="mic-01" />
    </Toggle>
  );
};

type Message = ComposerMessage<Settings | undefined>;

export default function ComposerAgentExample() {
  const queue = useMemo(() => createComposerQueue<Message>(), []);
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const { machine, workspace, branch, project, model, effort, mode } = settings;
  const working = busy ? "Working" : undefined;
  const activity = listening ? "Listening" : working;
  const chatting = machine === "Chat";

  const change = (next: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...next }));
  };

  useEffect(() => {
    const timer = setTimeout(
      () => {
        setBusy(false);
      },
      busy ? 6000 : 0
    );

    return () => {
      clearTimeout(timer);
    };
  }, [busy]);

  useComposerQueue(queue, {
    ready: !busy,
    send: async () => {
      await Promise.resolve();
      setBusy(true);
    },
  });

  return (
    <div className="grid w-full max-w-2xl min-w-0 gap-section">
      <Composer.Root
        scopeKey="agent"
        className="flex min-w-0 flex-col gap-group"
        label="Task"
        data={settings}
        attachments={{ upload: simulateUpload }}
        onSubmit={(message) => {
          if (busy) {
            queue.add(message);
          } else {
            setBusy(true);
          }
        }}
      >
        {!chatting && (
          <ModeShortcut
            onNext={() => {
              change({ mode: modes[(modes.indexOf(mode) + 1) % modes.length] });
            }}
          />
        )}
        <Composer.Queue
          queue={queue}
          detail={({ data }) => data && `${data.machine} · ${data.model}`}
          onEdit={({ data }) => {
            if (data) {
              setSettings(data);
            }
          }}
        />
        <Destinations
          value={machine}
          onChange={(next) => {
            change({ machine: next });
          }}
        />
        <Composer.Frame className="rounded-2xl">
          <Composer.DropOverlay />
          <Composer.Status activity={activity} />
          <Composer.Input
            className="min-h-24 px-4 py-4"
            placeholder={
              chatting ? "Ask anything" : "What would you like to build?"
            }
          />
          <Composer.Toolbar className="flex-wrap gap-related p-3 pt-0">
            <Menu>
              <MenuTrigger
                render={<InputGroupButton size="sm" />}
                aria-label={`Model: ${model}, ${effort} effort`}
              >
                <span className="text-foreground">{model}</span>
                {effort}
                <RotatingChevron />
              </MenuTrigger>
              <MenuContent side="top" align="start">
                <MenuList>
                  <Choices
                    label="Model"
                    options={models}
                    value={model}
                    onChange={(next) => {
                      change({ model: next });
                    }}
                  />
                  <MenuSeparator />
                  <Choices
                    label="Effort"
                    options={efforts}
                    value={effort}
                    onChange={(next) => {
                      change({ effort: next });
                    }}
                  />
                </MenuList>
              </MenuContent>
            </Menu>
            {!chatting && (
              <Picker
                label="Project"
                options={projects}
                value={project}
                onChange={(next) => {
                  change({ project: next });
                }}
                extra={
                  project && (
                    <MenuItem
                      onClick={() => {
                        change({ project: "" });
                      }}
                    >
                      Remove project
                    </MenuItem>
                  )
                }
              >
                <Icon name="cube" />
              </Picker>
            )}
            <div className="ms-auto flex shrink-0 items-center gap-related">
              <Composer.Attach
                render={<InputGroupButton size="icon-sm" />}
                aria-label="Attach files"
              >
                <Icon name="plus" />
              </Composer.Attach>
              <Dictate listening={listening} onChange={setListening} />
              <Composer.Submit
                label={busy ? "Queue" : "Send"}
                className="size-8 rounded-full"
              >
                <Icon name="arrow-up" />
              </Composer.Submit>
            </div>
          </Composer.Toolbar>
        </Composer.Frame>
        <div className="flex flex-wrap items-center gap-related text-muted-foreground">
          {!chatting && (
            <>
              <Picker
                label="Workspace"
                options={workspaces}
                value={workspace}
                onChange={(next) => {
                  change({ workspace: next });
                }}
              >
                <Icon name="folder-01" />
              </Picker>
              <Picker
                label="Branch"
                options={branches}
                value={branch}
                onChange={(next) => {
                  change({ branch: next });
                }}
              >
                <Icon name="git-branch" />
              </Picker>
              <Picker
                label="Permissions"
                options={modes}
                value={mode}
                onChange={(next) => {
                  change({ mode: next });
                }}
              >
                <Icon name="shield-01" />
              </Picker>
            </>
          )}
          <div className="ms-auto flex items-center gap-related text-caption tabular-nums">
            {activity && <span aria-hidden>{activity}</span>}
            <ContextMeter {...context} className="size-8 [&_svg]:size-5">
              <p className="text-caption text-muted-foreground">
                {(context.limit - context.used).toLocaleString("en")} tokens
                remaining
              </p>
            </ContextMeter>
          </div>
        </div>
        <Composer.FileErrors />
        <Composer.Error />
        {!busy && <Starters />}
      </Composer.Root>
      <Item
        variant="card"
        className="gap-group p-4"
        render={<Link to="https://ui.erbium.app/docs/blocks/composer" />}
      >
        <Icon name="cube" />
        <ItemContent>
          <ItemTitle>Build an agent composer</ItemTitle>
          <ItemDescription>
            Explore the composer API and examples
          </ItemDescription>
        </ItemContent>
        <Icon name="arrow-up-right-01" />
      </Item>
    </div>
  );
}
