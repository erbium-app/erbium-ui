import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@erbium/ui/components/meter";

const meters = [
  { label: "Default", value: 24, variant: "default" },
  { label: "Info", value: 40, variant: "info" },
  { label: "Success", value: 56, variant: "success" },
  { label: "Warning", value: 82, variant: "warning" },
  { label: "Error", value: 97, variant: "error" },
] as const;

export default function MeterVariantsExample() {
  return (
    <div className="grid w-72 gap-group">
      {meters.map(({ label, value, variant }) => (
        <Meter key={variant} value={value} variant={variant}>
          <MeterLabel>{label}</MeterLabel>
          <MeterValue />
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      ))}
    </div>
  );
}
