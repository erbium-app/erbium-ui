import type { ComponentProps, ReactNode } from "react";

import { InputGroupButton } from "#components/input-group";
import {
  Meter,
  MeterLabel,
  MeterValue,
  MeterTrack,
  MeterIndicator,
} from "#components/meter";
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover";

type ContextLevel = "ok" | "high" | "full";

const levelOf = (share: number): ContextLevel => {
  if (share >= 0.95) {
    return "full";
  }

  return share >= 0.8 ? "high" : "ok";
};

const radius = 6;

const circumference = 2 * Math.PI * radius;

interface ContextMeterProps {
  /** Tokens the conversation takes up. */
  used: number;
  /** Tokens the model can read at once. */
  limit: number;
  label?: string;
  /** Writes a number of tokens, in the reader's language. */
  format?: (tokens: number) => string;
  /** More for the popover, such as what takes the room and a button to compact it. */
  children?: ReactNode;
  className?: string;
  side?: ComponentProps<typeof PopoverContent>["side"];
}

const compact = new Intl.NumberFormat("en", {
  maximumFractionDigits: 1,
  notation: "compact",
});

const formatTokens = (tokens: number) => compact.format(tokens);

/**
 * How full the model's context is: a ring for the composer's toolbar that opens the numbers. It
 * turns to the warning colour at 80% and the error colour at 95%.
 */
const ContextMeter = ({
  used,
  limit,
  label = "Context",
  format = formatTokens,
  children,
  className,
  side = "top",
}: ContextMeterProps) => {
  const share = limit > 0 ? Math.min(Math.max(used / limit, 0), 1) : 0;
  const level = levelOf(share);
  const amounts = `${format(used)} / ${format(limit)}`;

  return (
    <Popover>
      <PopoverTrigger
        render={<InputGroupButton size="icon-sm" />}
        aria-label={`${label}: ${amounts}`}
        data-level={level}
        className={className}
      >
        <svg aria-hidden viewBox="0 0 16 16" fill="none" strokeWidth={2}>
          <circle
            cx={8}
            cy={8}
            r={radius}
            className="stroke-current opacity-25"
          />
          <circle
            cx={8}
            cy={8}
            r={radius}
            transform="rotate(-90 8 8)"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - share)}
            data-level={level}
            className="stroke-current transition-all duration-ui ease-ui-out data-[level=full]:stroke-error data-[level=high]:stroke-warning motion-reduce:transition-none"
          />
        </svg>
      </PopoverTrigger>
      <PopoverContent side={side} align="end">
        <Meter value={share * 100} getAriaValueText={() => amounts}>
          <MeterLabel>{label}</MeterLabel>
          <MeterValue>{() => amounts}</MeterValue>
          <MeterTrack>
            <MeterIndicator
              data-level={level}
              className="data-[level=full]:bg-error data-[level=high]:bg-warning"
            />
          </MeterTrack>
        </Meter>
        {children}
      </PopoverContent>
    </Popover>
  );
};

export { ContextMeter };

export type { ContextMeterProps };
