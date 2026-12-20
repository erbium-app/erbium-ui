import {
  Cropper,
  CropperControls,
  CropperFrame,
  CropperImage,
  CropperViewport,
} from "@erbium/ui/components/cropper";

export default function CropperOverviewExample() {
  return (
    <Cropper aspectRatio={4 / 3} className="w-96 max-w-full">
      <CropperViewport aria-label="Crop photo">
        <CropperImage
          crossOrigin="anonymous"
          src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1600"
        />
        <CropperFrame />
      </CropperViewport>
      <CropperControls />
    </Cropper>
  );
}
