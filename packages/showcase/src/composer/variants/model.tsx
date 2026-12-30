import {
  createComposerQueue,
  createComposerStash,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerMessage, ComposerStash } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { useMemo, useState } from "react";

import { ModelSelect, EffortSelect } from "#composer/examples/model-select";
import type { ModelSelectItem } from "#composer/examples/model-select";
import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

const levels = [
  { value: "default", label: "Default" },
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
];

const models = [
  {
    value: "openai/gpt-5-2",
    label: "GPT-5.2",
    provider: "OpenAI",
    icon: "openai",
    efforts: levels,
    limit: 200_000,
  },
  {
    value: "openai/gpt-5-2-mini",
    label: "GPT-5.2 Mini",
    provider: "OpenAI",
    icon: "openai",
    efforts: [],
    limit: 128_000,
  },
  {
    value: "anthropic/claude-sonnet",
    label: "Claude Sonnet",
    provider: "Anthropic",
    icon: "claude",
    efforts: levels,
    limit: 200_000,
  },
  {
    value: "relay/anthropic/claude-sonnet",
    label: "Claude Sonnet",
    provider: "Anthropic via Relay",
    icon: "claude",
    efforts: [],
    limit: 200_000,
    disabled: true,
    detail: "Offline",
  },
] satisfies (ModelSelectItem & { efforts: typeof levels; limit: number })[];

export default function ComposerModelExample() {
  const [model, setModel] = useState(models[0]);
  const [effort, setEffort] = useState("default");

  const data = useMemo(
    () => ({
      model: model.value,
      ...(effort !== "default" && { effort }),
    }),
    [model, effort]
  );

  const stored = useMemo(() => createComposerStash(), []);
  const [held, setHeld] = useState<typeof data>();

  const restore = (saved: typeof data | undefined) => {
    const previous = models.find((item) => item.value === saved?.model);

    if (previous) {
      setModel(previous);
      setEffort(saved?.effort ?? "default");
    }
  };

  const stash: ComposerStash = {
    ...stored,
    set(next, reason) {
      if (reason === "restore") {
        restore(held);
      }

      setHeld(next ? data : undefined);
      stored.set(next, reason);
    },
  };

  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<typeof data | undefined>>(),
    []
  );

  const { chat, prompts, send } = useSimulatedChat();

  const session = useComposerSession<ComposerMessage<typeof data | undefined>>({
    chat,
    queue,
    send(message, details) {
      const settings = [message.data?.model, message.data?.effort]
        .filter(Boolean)
        .join(" · ");

      send(
        { ...message, markdown: `${settings} — ${message.markdown}` },
        details
      );
    },
  });

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Composer.Root
        className="grid gap-related"
        label="Task"
        data={data}
        scopeKey="model"
        session={session}
        attachments={{ upload: simulateUpload }}
      >
        <Composer.Queue
          queue={queue}
          detail={({ data: saved }) =>
            [saved?.model, saved?.effort].filter(Boolean).join(" · ")
          }
          stash={stash}
          onEdit={({ data: saved }) => {
            restore(saved);
          }}
        />
        <Composer.Stash stash={stash} />
        <Composer.Frame>
          <Composer.DropOverlay />
          <Composer.Status />
          <Composer.Input placeholder="Ask anything" />
          <Composer.Toolbar className="@container flex-wrap gap-y-tight">
            <Composer.Tools />
            <ModelSelect
              className="-ms-2 max-w-32 @sm:max-w-44"
              items={models}
              value={model.value}
              onValueChange={(value) => {
                const next = models.find((item) => item.value === value);

                if (next) {
                  setModel(next);

                  if (!next.efforts.some((level) => level.value === effort)) {
                    setEffort("default");
                  }
                }
              }}
            />
            <EffortSelect
              items={model.efforts}
              value={effort}
              onValueChange={setEffort}
            />
            <div className="ms-auto flex shrink-0 items-center gap-related">
              <ContextMeter used={82_000} limit={model.limit} />
              <Composer.Submit />
            </div>
          </Composer.Toolbar>
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>
      <output className="text-caption wrap-anywhere whitespace-pre-wrap empty:hidden">
        {prompts.join("\n")}
      </output>
    </div>
  );
}
