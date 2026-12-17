import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { Matrix } from "@erbium/ui/components/matrix";
import { Message, MessageContent } from "@erbium/ui/components/message";
import { useState } from "react";

import { useScriptedRun } from "#trace/run";

const thought =
  "CI installs with a frozen lockfile, so it stops when package.json and the lockfile disagree. Check the last commit, then reproduce the install.";

const commands = [
  { command: "pnpm --version", output: "10.18.0" },
  {
    command: "git diff --stat HEAD~1",
    output: " package.json | 2 +-\n 1 file changed",
  },
  {
    command: "pnpm install --frozen-lockfile",
    error: "ERR_PNPM_OUTDATED_LOCKFILE  pnpm-lock.yaml is not up to date",
  },
];

const sources = [
  { title: "pnpm install", url: "https://pnpm.io/cli/install" },
  {
    title: "Continuous integration",
    url: "https://pnpm.io/continuous-integration",
  },
];

// Thinking, three commands, then the sources.
const delays = [1600, 700, 900, 1200, 900] as const;

const ThinkingRow = ({ running }: { running: boolean }) => {
  const [open, setOpen] = useState<boolean>();

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>
        <TraceLine status={running ? "streaming" : "complete"}>
          {running ? (
            <TraceIcon>
              <Matrix status="streaming" />
            </TraceIcon>
          ) : null}
          <TraceTitle>{running ? "Thinking" : "Thought for 2s"}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>{thought}</TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

const CommandRow = ({
  command,
  output,
  error,
  running,
}: (typeof commands)[number] & { running: boolean }) => {
  let status: TraceStatus = "complete";
  let verb = "Ran";

  if (running) {
    status = "input-complete";
    verb = "Running";
  } else if (error !== undefined) {
    status = "error";
    verb = "Failed to run";
  }

  return (
    <TraceCollapsible disabled={running}>
      <TraceCollapsibleTrigger>
        <TraceLine status={status}>
          {running ? (
            <TraceIcon>
              <Matrix status="input-complete" />
            </TraceIcon>
          ) : null}
          <TraceTitle>
            {verb} {command}
          </TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="font-mono whitespace-pre-wrap">
        {error ?? output}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

export default function TraceOverviewExample() {
  const { done, replay, run, step } = useScriptedRun(delays);
  const sourcesStep = 1 + commands.length;

  return (
    <div className="flex w-full max-w-sm flex-col gap-group">
      <Message align="end">
        <MessageContent>
          <Bubble align="end">
            <BubbleContent>Why does pnpm install fail in CI?</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message key={run}>
        <MessageContent className="gap-group">
          <Trace>
            <ThinkingRow running={step === 0} />
            {commands.slice(0, step).map((entry, index) => (
              <CommandRow
                key={entry.command}
                {...entry}
                running={step === index + 1}
              />
            ))}
            {step >= sourcesStep ? (
              <TraceCollapsible>
                <TraceCollapsibleTrigger>
                  <TraceLine status={done ? "complete" : "streaming"}>
                    {done ? null : (
                      <TraceIcon>
                        <Matrix status="input-complete" />
                      </TraceIcon>
                    )}
                    <TraceTitle>
                      {done ? "Used" : "Using"} {sources.length} sources
                    </TraceTitle>
                  </TraceLine>
                </TraceCollapsibleTrigger>
                <TraceCollapsibleContent>
                  <Trace>
                    {sources.map((source) => (
                      <Link key={source.url} to={source.url}>
                        <TraceLine>
                          <TraceTitle>{source.title}</TraceTitle>
                          <TraceIcon>
                            <Icon
                              name="arrow-up-right-01"
                              className="rtl:-scale-x-100"
                            />
                          </TraceIcon>
                        </TraceLine>
                      </Link>
                    ))}
                  </Trace>
                </TraceCollapsibleContent>
              </TraceCollapsible>
            ) : null}
          </Trace>
          {done ? (
            <p>
              The last commit changed package.json without the lockfile. Run
              pnpm install and commit pnpm-lock.yaml.
            </p>
          ) : null}
        </MessageContent>
      </Message>
      {done ? (
        <Button
          className="self-start"
          variant="outline"
          size="sm"
          onClick={replay}
        >
          Replay
        </Button>
      ) : null}
    </div>
  );
}
