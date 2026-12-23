import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { IconName } from "@erbium-ui/icons";
import { Badge } from "@erbium/ui/components/badge";
import { Icon } from "@erbium/ui/components/icon";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui/components/segmented-control";
import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";
import { Truncate } from "@erbium/ui/components/truncate";
import { cn } from "@erbium/ui/lib/utils";
import { useState } from "react";

type ProviderId =
  | "anthropic"
  | "openai"
  | "google"
  | "deepseek"
  | "xai"
  | "meta"
  | "mistral"
  | "qwen"
  | "moonshot"
  | "zai";

type Effort = "low" | "high" | "max";

interface Provider {
  id: ProviderId;
  icon: IconName;
  label: string;
}

interface Model {
  id: string;
  provider: ProviderId;
  name: string;
  detail?: string;
  free?: boolean;
}

const deepSeekFreeId = "deepseek-v4-1-flash-1214-free";
const deepSeekId = "deepseek-v4-1-flash-1214";

const providers: readonly Provider[] = [
  { id: "anthropic", icon: "claude", label: "Anthropic" },
  { id: "openai", icon: "openai", label: "OpenAI" },
  { id: "google", icon: "google", label: "Google" },
  { id: "deepseek", icon: "deepseek", label: "DeepSeek" },
  { id: "xai", icon: "xai", label: "xAI" },
  { id: "meta", icon: "meta", label: "Meta" },
  { id: "mistral", icon: "mistral", label: "Mistral" },
  { id: "qwen", icon: "qwen", label: "Qwen" },
  { id: "moonshot", icon: "kimi", label: "Moonshot" },
  { id: "zai", icon: "zai", label: "Z.ai" },
];

const models: readonly Model[] = [
  {
    detail: "Medium",
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
  },
  {
    detail: "Medium",
    id: "claude-fable-5-2-fast",
    name: "Claude Fable 5.2 Fast",
    provider: "anthropic",
  },
  {
    detail: "Medium",
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
  },
  {
    detail: "Medium",
    id: "claude-opus-5-5-fast",
    name: "Claude Opus 5.5 Fast",
    provider: "anthropic",
  },
  {
    detail: "High",
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
  },
  {
    detail: "High",
    id: "gpt-5-2",
    name: "GPT-5.2",
    provider: "openai",
  },
  {
    detail: "Medium",
    id: "gpt-5-2-mini",
    name: "GPT-5.2 Mini",
    provider: "openai",
  },
  {
    detail: "High",
    id: "gpt-5-2-pro",
    name: "GPT-5.2 Pro",
    provider: "openai",
  },
  {
    detail: "Max",
    id: "o4-pro",
    name: "o4 Pro",
    provider: "openai",
  },
  {
    detail: "High",
    id: "gemini-3-1-pro",
    name: "Gemini 3.1 Pro",
    provider: "google",
  },
  {
    detail: "Medium",
    id: "gemini-3-1-flash",
    name: "Gemini 3.1 Flash",
    provider: "google",
  },
  {
    detail: "Low",
    id: "gemini-3-1-flash-lite",
    name: "Gemini 3.1 Flash Lite",
    provider: "google",
  },
  {
    free: true,
    id: deepSeekFreeId,
    name: "DeepSeek V4.1 Flash 1214",
    provider: "deepseek",
  },
  {
    id: deepSeekId,
    name: "DeepSeek V4.1 Flash 1214",
    provider: "deepseek",
  },
  {
    detail: "High",
    id: "deepseek-v4-1-pro",
    name: "DeepSeek V4.1 Pro",
    provider: "deepseek",
  },
  {
    detail: "High",
    id: "grok-4-1",
    name: "Grok 4.1",
    provider: "xai",
  },
  {
    detail: "Low",
    id: "grok-4-1-fast",
    name: "Grok 4.1 Fast",
    provider: "xai",
  },
  {
    detail: "Medium",
    id: "grok-code-fast",
    name: "Grok Code Fast",
    provider: "xai",
  },
  {
    detail: "High",
    id: "llama-5-405b",
    name: "Llama 5 405B",
    provider: "meta",
  },
  {
    detail: "Medium",
    id: "llama-5-scout",
    name: "Llama 5 Scout",
    provider: "meta",
  },
  {
    id: "llama-4-maverick",
    name: "Llama 4 Maverick",
    provider: "meta",
  },
  {
    detail: "High",
    id: "mistral-large-3",
    name: "Mistral Large 3",
    provider: "mistral",
  },
  {
    detail: "Medium",
    id: "mistral-medium-3-1",
    name: "Mistral Medium 3.1",
    provider: "mistral",
  },
  {
    detail: "Low",
    id: "codestral",
    name: "Codestral",
    provider: "mistral",
  },
  {
    detail: "High",
    id: "qwen3-5-max",
    name: "Qwen3.5 Max",
    provider: "qwen",
  },
  {
    detail: "Medium",
    id: "qwen3-5-coder",
    name: "Qwen3.5 Coder",
    provider: "qwen",
  },
  {
    detail: "Low",
    id: "qwen3-5-flash",
    name: "Qwen3.5 Flash",
    provider: "qwen",
  },
  {
    detail: "High",
    id: "kimi-k2-5-thinking",
    name: "Kimi K2.5 Thinking",
    provider: "moonshot",
  },
  {
    detail: "Medium",
    id: "kimi-k2-5-turbo",
    name: "Kimi K2.5 Turbo",
    provider: "moonshot",
  },
  {
    detail: "Low",
    id: "glm-5-3-low",
    name: "GLM 5.3",
    provider: "zai",
  },
  {
    detail: "High",
    id: "glm-5-3",
    name: "GLM 5.3",
    provider: "zai",
  },
  {
    detail: "Medium",
    id: "glm-5-2-air",
    name: "GLM 5.2 Air",
    provider: "zai",
  },
];

const efforts = [
  { label: "Low", value: "low" },
  { label: "High", value: "high" },
  { label: "Max", value: "max" },
] as const satisfies readonly { label: string; value: Effort }[];

const initialModel = deepSeekFreeId;

const initialRecent = [deepSeekFreeId, "glm-5-3-low", deepSeekId] as const;

const providerById = new Map(
  providers.map((provider) => [provider.id, provider])
);

const modelById = new Map(models.map((model) => [model.id, model]));

const modelLabel = (model: Model) =>
  [model.name, model.detail, model.free === true ? "Free" : null]
    .filter(Boolean)
    .join(" ");

const modelItems = models.map((model) => ({
  label: modelLabel(model),
  value: model.id,
}));

const ModelItem = ({ model }: { model: Model }) => {
  const provider = providerById.get(model.provider);

  if (provider === undefined) {
    return null;
  }

  const label = modelLabel(model);

  return (
    <SelectItem
      aria-label={label}
      className="group/model-item"
      label={label}
      value={model.id}
    >
      <Icon
        className="size-4 shrink-0 text-muted-foreground group-data-highlighted/model-item:text-muted-foreground"
        name={provider.icon}
      />
      <Truncate className="min-w-0" tooltip>
        {model.name}
      </Truncate>
      {model.detail !== undefined && (
        <Badge
          className="-mx-2 text-muted-foreground group-data-highlighted/model-item:text-muted-foreground"
          variant="ghost"
        >
          {model.detail}
        </Badge>
      )}
      {model.free === true && (
        <Badge
          className="-mx-2 text-link group-data-highlighted/model-item:text-link"
          variant="ghost"
        >
          Free
        </Badge>
      )}
    </SelectItem>
  );
};

interface ModelSelectorProps {
  className?: string;
}

/**
 * A model picker composed from Select: search, recent models, provider groups and a reasoning
 * effort footer. The catalog and persistence belong to the host.
 */
const ModelSelector = ({ className }: ModelSelectorProps = {}) => {
  const [selected, setSelected] = useState(initialModel);
  const [recent, setRecent] = useState<readonly string[]>(initialRecent);
  const [effort, setEffort] = useState<Effort>("high");

  const selectedModel = modelById.get(selected);

  const selectedProvider =
    selectedModel === undefined
      ? undefined
      : providerById.get(selectedModel.provider);

  const selectedEffort =
    efforts.find((entry) => entry.value === effort)?.label ?? "High";

  const recentModels = recent.flatMap((id) => {
    const model = modelById.get(id);

    return model === undefined ? [] : [model];
  });

  const recentIds = new Set(recentModels.map((model) => model.id));

  const groups = providers.flatMap((provider) => {
    const entries = models.filter(
      (model) => model.provider === provider.id && !recentIds.has(model.id)
    );

    return entries.length === 0 ? [] : [{ models: entries, provider }];
  });

  return (
    <Select<string>
      items={modelItems}
      onValueChange={(value) => {
        if (value === null) {
          return;
        }

        setSelected(value);
        setRecent((current) =>
          [value, ...current.filter((id) => id !== value)].slice(0, 3)
        );
      }}
      searchable
      value={selected}
    >
      <SelectTrigger aria-label="Model" className={cn("w-52", className)}>
        {selectedProvider !== undefined && (
          <Icon
            className="size-4 shrink-0 text-muted-foreground"
            name={selectedProvider.icon}
          />
        )}
        <SelectValue placeholder="Choose a model">
          {selectedModel === undefined ? null : (
            <>
              <Truncate className="min-w-0" tooltip>
                {selectedModel.name}
              </Truncate>
              <Badge className="-mx-2 text-muted-foreground" variant="ghost">
                {selectedEffort}
              </Badge>
              {selectedModel.free === true && (
                <Badge className="-mx-2 text-link" variant="ghost">
                  Free
                </Badge>
              )}
            </>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className="w-88"
        style={{ maxHeight: "min(var(--available-height, 100dvh), 29rem)" }}
      >
        <SelectSearch aria-label="Search models" placeholder="Search models" />
        <SelectEmpty>No models found.</SelectEmpty>
        <SelectList>
          {recentModels.length > 0 && (
            <SelectGroup>
              <SelectLabel>Recent</SelectLabel>
              {recentModels.map((model) => (
                <ModelItem key={`recent-${model.id}`} model={model} />
              ))}
            </SelectGroup>
          )}
          {groups.map(({ models: providerModels, provider }) => (
            <SelectGroup key={provider.id}>
              <SelectLabel>{provider.label}</SelectLabel>
              {providerModels.map((model) => (
                <ModelItem key={`${provider.id}-${model.id}`} model={model} />
              ))}
            </SelectGroup>
          ))}
        </SelectList>
        <div className="shrink-0 border-t border-border p-1.5">
          <SegmentedControl
            aria-label="Reasoning effort"
            className="w-full"
            render={
              <RadioGroup<Effort>
                onValueChange={(value) => {
                  setEffort(value);
                }}
                value={effort}
              />
            }
          >
            {efforts.map(({ label, value }) => (
              <SegmentedControlItem
                key={value}
                render={<Radio.Root value={value} />}
              >
                {label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </SelectContent>
    </Select>
  );
};

export default function SelectModelsExample() {
  return <ModelSelector />;
}

export { ModelSelector };
