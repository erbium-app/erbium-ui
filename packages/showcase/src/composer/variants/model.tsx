import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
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
          onEdit={({ data: saved }) => {
            const previous = models.find((item) => item.value === saved?.model);

            if (previous) {
              setModel(previous);
              setEffort(saved?.effort ?? "default");
            }
          }}
        />
        <Composer.Frame>
          <Composer.DropOverlay />
          <Composer.Status />
          <Composer.Input placeholder="Ask anything" />
          <Composer.Toolbar className="flex-wrap">
            <Composer.Tools />
            <ModelSelect
              className="-ms-2"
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
            <div className="ms-auto flex items-center gap-related">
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
