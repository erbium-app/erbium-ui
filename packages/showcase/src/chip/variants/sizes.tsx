import { Chip, ChipLabel, ChipMedia } from "@erbium/ui/components/chip";
import { Icon } from "@erbium/ui/components/icon";

const sizes = [
  { label: "Extra small", size: "xs" },
  { label: "Small", size: "sm" },
  { label: "Default", size: "default" },
  { label: "Large", size: "lg" },
] as const;

export default function ChipSizesExample() {
  return (
    <div className="flex flex-wrap items-center gap-related">
      {sizes.map(({ label, size }) => (
        <Chip key={size} size={size}>
          <ChipMedia>
            <Icon name="file-01" />
          </ChipMedia>
          <ChipLabel>{label}</ChipLabel>
        </Chip>
      ))}
    </div>
  );
}
