import {
  CropperControls,
  CropperImage,
  CropperSelection,
  CropperViewport,
  SelectionCropper,
} from "@erbium/ui/components/cropper";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui/components/toggle-group";
import { useState } from "react";

const RATIOS = [
  { label: "Free", value: "free" },
  { label: "1:1", ratio: 1, value: "square" },
  { label: "4:3", ratio: 4 / 3, value: "landscape" },
  { label: "16:9", ratio: 16 / 9, value: "wide" },
];

export default function CropperSelectionExample() {
  const [selected, setSelected] = useState("free");
  const aspectRatio = RATIOS.find(({ value }) => value === selected)?.ratio;

  return (
    <div className="flex w-xl max-w-full flex-col gap-related">
      <ToggleGroup
        aria-label="Aspect ratio"
        size="sm"
        variant="outline"
        value={[selected]}
        onValueChange={([next]) => {
          // Pressing the active ratio again keeps it.
          setSelected(next ?? selected);
        }}
      >
        {RATIOS.map(({ label, value }) => (
          <ToggleGroupItem key={value} value={value}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <SelectionCropper aspectRatio={aspectRatio} minSize={64}>
        <CropperViewport aria-label="Crop image" className="h-96">
          <CropperImage
            crossOrigin="anonymous"
            src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1600"
          />
          <CropperSelection />
        </CropperViewport>
        <CropperControls />
      </SelectionCropper>
    </div>
  );
}
