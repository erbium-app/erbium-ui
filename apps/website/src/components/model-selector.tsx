import { useComposerAvailability } from "@erbium-ui/react/composer";
import type { Capabilities, Target } from "@erbium-ui/react/session";
import { ComputerSelect } from "@erbium/showcase/composer-examples/computer-select";
import {
  ModelSelect,
  EffortSelect,
} from "@erbium/showcase/composer-examples/model-select";

import { computers } from "@/chat/tools";

const displayName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

interface SessionSettingsProps {
  value: Target;
  onChange: (choice: Target) => void;
  locked: boolean;
  models: Capabilities["models"];
}

export const SessionSettings = ({
  value,
  onChange,
  locked,
  models,
}: SessionSettingsProps) => {
  const availability = useComposerAvailability();

  const fixed =
    locked || availability === "submitting" || availability === "uncertain";

  const selected = models.find(({ id }) => id === value.model);
  const levels = selected?.efforts ?? [];
  const { effort, ...base } = value;

  return (
    <>
      <ComputerSelect
        className="max-w-32 @md:max-w-44"
        computers={computers}
        value={value.hostId}
        {...(fixed
          ? {}
          : {
              onValueChange: (hostId: string) => {
                onChange({ ...value, hostId });
              },
            })}
      />
      <ModelSelect
        className="max-w-32 @md:max-w-44"
        items={models.map(({ id }) => ({
          value: id,
          label: displayName(id),
          provider: "Demo",
        }))}
        disabled={fixed}
        value={value.model ?? null}
        onValueChange={(model) => {
          const next = models.find(({ id }) => id === model);

          if (next) {
            onChange(
              effort !== undefined && next.efforts.includes(effort)
                ? { ...value, model }
                : { ...base, model }
            );
          }
        }}
      />
      {levels.length > 0 && (
        <EffortSelect
          items={[
            { value: "default", label: "Default" },
            ...levels.map((level) => ({
              value: level,
              label: displayName(level),
            })),
          ]}
          disabled={fixed}
          value={effort ?? "default"}
          onValueChange={(level) => {
            onChange(level === "default" ? base : { ...base, effort: level });
          }}
        />
      )}
    </>
  );
};
