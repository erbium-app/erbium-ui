import { Field, FieldLabel } from "@erbium/ui/components/field";
import {
  Meter,
  MeterLabel,
  MeterRing,
  MeterValue,
} from "@erbium/ui/components/meter";
import { Slider } from "@erbium/ui/components/slider";
import { useState } from "react";

const capacity = 200;

export default function CircularMeterExample() {
  const [used, setUsed] = useState(128);

  return (
    <div className="grid w-64 max-w-full justify-items-center gap-section">
      <Meter
        value={used}
        max={capacity}
        className="w-fit flex-col items-center"
      >
        <div className="relative grid place-items-center">
          <MeterRing className="size-16 text-primary" strokeLinecap="round" />
          <MeterValue className="absolute ms-0" />
        </div>
        <MeterLabel>Storage used</MeterLabel>
      </Meter>
      <Field className="gap-related">
        <div className="flex items-center justify-between gap-related">
          <FieldLabel>Disk usage</FieldLabel>
          <span className="text-caption text-muted-foreground tabular-nums">
            {used} / {capacity} GB
          </span>
        </div>
        <Slider
          value={used}
          max={capacity}
          onValueChange={(value) => {
            setUsed(value);
          }}
          format={{ style: "unit", unit: "gigabyte" }}
        />
      </Field>
    </div>
  );
}
