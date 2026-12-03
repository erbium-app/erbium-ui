import { Marker, MarkerContent } from "@erbium/ui/components/marker";

export const MarkerVariantsDemo = () => (
  <div className="flex w-full max-w-sm flex-col gap-section py-12">
    <Marker>
      <MarkerContent>A default marker for inline notes.</MarkerContent>
    </Marker>
    <Marker variant="separator">
      <MarkerContent>A separator marker</MarkerContent>
    </Marker>
    <Marker variant="border">
      <MarkerContent>A border marker for row boundaries.</MarkerContent>
    </Marker>
  </div>
);
