import {
  Cropper,
  CropperControls,
  CropperFrame,
  CropperImage,
  CropperViewport,
  CropperZoom,
} from "@erbium/ui/components/cropper";

export default function CropperRoundExample() {
  return (
    <Cropper aspectRatio={1} className="w-72 max-w-full">
      <CropperViewport aria-label="Crop profile photo" className="h-72">
        <CropperImage
          crossOrigin="anonymous"
          src="https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=1200"
        />
        <CropperFrame className="rounded-full" />
      </CropperViewport>
      <CropperControls>
        <CropperZoom />
      </CropperControls>
    </Cropper>
  );
}
