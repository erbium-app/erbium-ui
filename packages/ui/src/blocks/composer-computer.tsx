import { Badge } from "#components/badge";
import { Icon } from "#components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/select";
import { Truncate } from "#components/truncate";
import { cn } from "#lib/utils";

const icons = {
  cloud: "cloud",
  computer: "computer",
  laptop: "laptop",
  server: "server-stack-01",
} as const;

interface ComposerComputerOption {
  id: string;
  label: string;
  kind?: keyof typeof icons;
  online: boolean;
}

const labels = {
  trigger: "Computer",
  placeholder: "Choose a computer",
  unavailable: "Unavailable",
  offline: "Offline",
};

interface ComposerComputerProps {
  computers: readonly ComposerComputerOption[];
  value: string | null;
  /** Omit for a conversation bound to one computer. */
  onValueChange?: (id: string) => void;
  labels?: Partial<typeof labels>;
  className?: string;
}

/** The host authorizes the destination and commits the selection. */
const ComposerComputer = ({
  computers,
  value,
  onValueChange,
  labels: overrides,
  className,
}: ComposerComputerProps) => {
  const text = { ...labels, ...overrides };
  const current = computers.find((computer) => computer.id === value);

  const title =
    current?.label ?? (value === null ? text.placeholder : text.unavailable);

  const content = (
    <>
      <Icon name={icons[current?.kind ?? "computer"]} />
      <Truncate dir="auto" tooltip>
        {title}
      </Truncate>
      {current?.online === false && (
        <Badge variant="warning">{text.offline}</Badge>
      )}
    </>
  );

  if (!onValueChange) {
    return (
      <span
        data-slot="composer-computer"
        className={cn(
          "inline-flex max-w-44 min-w-0 items-center gap-tight text-control-sm text-muted-foreground",
          className
        )}
      >
        <span className="sr-only">{text.trigger}</span>
        {content}
      </span>
    );
  }

  return (
    <Select
      value={current?.id ?? null}
      disabled={computers.length === 0}
      onValueChange={(id) => {
        if (
          id !== null &&
          computers.some((computer) => computer.id === id && computer.online)
        ) {
          onValueChange(id);
        }
      }}
    >
      <SelectTrigger
        data-slot="composer-computer"
        size="sm"
        aria-label={text.trigger}
        className={cn("max-w-44 surface-flat", className)}
      >
        <SelectValue>{content}</SelectValue>
      </SelectTrigger>
      <SelectContent align="start" side="top" alignItemWithTrigger={false}>
        {computers.map((computer) => (
          <SelectItem
            key={computer.id}
            value={computer.id}
            label={computer.label}
            disabled={!computer.online}
          >
            <Icon name={icons[computer.kind ?? "computer"]} />
            <Truncate dir="auto" className="max-w-48">
              {computer.label}
            </Truncate>
            {!computer.online && (
              <Badge variant="warning">{text.offline}</Badge>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export { ComposerComputer };

export type { ComposerComputerOption, ComposerComputerProps };
