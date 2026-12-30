import type { IconName } from "@erbium-ui/icons";

import { Icon } from "#components/icon";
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
} from "#components/select";
import { Truncate } from "#components/truncate";
import { cn } from "#lib/utils";

interface ComposerReasoningItem {
  value: string;
  label: string;
  disabled?: boolean;
}

interface ComposerModelItem extends ComposerReasoningItem {
  provider?: string;
  icon?: IconName;
  detail?: string;
}

interface ChoiceProps<Item> {
  items: readonly Item[];
  value: string | null;
  onValueChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

const modelLabels = {
  trigger: "Model",
  placeholder: "Choose a model",
  search: "Search models",
  empty: "No models found.",
};

interface ComposerModelProps extends ChoiceProps<ComposerModelItem> {
  labels?: Partial<typeof modelLabels>;
}

/** Keep account and route IDs intact, even when two providers offer the same model. */
const ComposerModel = ({
  items,
  value,
  onValueChange,
  className,
  disabled,
  labels,
}: ComposerModelProps) => {
  if (items.length === 0) {
    return null;
  }

  const text = { ...modelLabels, ...labels };
  const selected = items.find((item) => item.value === value);
  const groups = new Map<string, ComposerModelItem[]>();

  for (const item of items) {
    const key = item.provider ?? "";
    const group = groups.get(key);

    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }

  return (
    <Select<string>
      searchable
      items={items}
      disabled={disabled}
      value={selected?.value ?? null}
      onValueChange={(next) => {
        if (next !== null) {
          onValueChange(next);
        }
      }}
    >
      <SelectTrigger
        data-slot="composer-model"
        aria-label={text.trigger}
        className={cn("w-fit max-w-44 justify-start surface-flat", className)}
        size="sm"
      >
        {selected?.icon && (
          <Icon className="text-muted-foreground" name={selected.icon} />
        )}
        <SelectValue className="flex-initial" placeholder={text.placeholder} />
      </SelectTrigger>
      <SelectContent className="w-72" side="top">
        <SelectSearch aria-label={text.search} placeholder={text.search} />
        <SelectEmpty>{text.empty}</SelectEmpty>
        <SelectList>
          {[...groups].map(([provider, models]) => (
            <SelectGroup key={provider}>
              {provider && <SelectLabel>{provider}</SelectLabel>}
              {models.map((model) => (
                <SelectItem
                  key={model.value}
                  disabled={model.disabled}
                  label={`${provider} ${model.label}`}
                  value={model.value}
                >
                  {model.icon && <Icon name={model.icon} />}
                  <Truncate className="min-w-0" tooltip>
                    {model.label}
                  </Truncate>
                  {model.detail !== undefined && (
                    <span className="ms-auto text-muted-foreground">
                      {model.detail}
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  );
};

const reasoningLabels = {
  trigger: "Reasoning effort",
  placeholder: "Default",
};

interface ComposerReasoningProps extends ChoiceProps<ComposerReasoningItem> {
  labels?: Partial<typeof reasoningLabels>;
}

/** Supply only the levels supported by the selected model. */
const ComposerReasoning = ({
  items,
  value,
  onValueChange,
  className,
  disabled,
  labels,
}: ComposerReasoningProps) => {
  if (items.length === 0) {
    return null;
  }

  const text = { ...reasoningLabels, ...labels };

  return (
    <Select<string>
      items={items}
      disabled={disabled}
      value={items.some((item) => item.value === value) ? value : null}
      onValueChange={(next) => {
        if (next !== null) {
          onValueChange(next);
        }
      }}
    >
      <SelectTrigger
        data-slot="composer-reasoning"
        aria-label={text.trigger}
        size="sm"
        className={cn("w-fit max-w-32 surface-flat", className)}
      >
        <SelectValue placeholder={text.placeholder} />
      </SelectTrigger>
      <SelectContent side="top" alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export { ComposerModel, ComposerReasoning };

export type {
  ComposerModelItem,
  ComposerModelProps,
  ComposerReasoningItem,
  ComposerReasoningProps,
};
