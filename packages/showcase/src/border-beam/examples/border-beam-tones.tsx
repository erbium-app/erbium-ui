import { BorderBeam } from "@erbium/ui/blocks/border-beam";

const tones = [
  { className: "", label: "Ring" },
  { className: "border-beam-success", label: "Success" },
  { className: "border-beam-info", label: "Info" },
  { className: "border-beam-warning", label: "Warning" },
  { className: "border-beam-error", label: "Error" },
];

export default function BorderBeamTonesExample() {
  return (
    <div className="grid w-full max-w-2xl grid-cols-2 gap-group sm:grid-cols-3">
      {tones.map(({ className, label }) => (
        <div
          key={label}
          className="relative rounded-lg surface-panel p-panel text-caption"
        >
          {label}
          <BorderBeam className={className} playback="loop" />
        </div>
      ))}
    </div>
  );
}
