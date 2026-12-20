import { Button } from "@erbium/ui/components/button";
import {
  CropperImage,
  CropperSelection,
  CropperViewport,
  SelectionCropper,
} from "@erbium/ui/components/cropper";
import type { CropperValue } from "@erbium/ui/components/cropper";
import { useState } from "react";

export default function CropperControlledExample() {
  // `null` until a crop is chosen: the cropper shows its default.
  const [value, setValue] = useState<CropperValue | null>(null);

  return (
    <div className="flex w-96 max-w-full flex-col gap-related">
      <SelectionCropper value={value} onValueChange={setValue}>
        <CropperViewport aria-label="Crop image">
          <CropperImage src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=1600" />
          <CropperSelection />
        </CropperViewport>
      </SelectionCropper>
      <div className="flex items-center justify-between gap-related">
        <output className="text-metadata text-muted-foreground tabular-nums">
          {value
            ? `${Math.round(value.crop.width)} × ${Math.round(value.crop.height)} at ${Math.round(value.crop.x)}, ${Math.round(value.crop.y)}`
            : "Not cropped yet"}
        </output>
        <Button
          variant="outline"
          size="sm"
          disabled={value === null}
          onClick={() => {
            setValue(null);
          }}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
