import { Marker, MarkerContent } from "@erbium/ui/components/marker";

export const MarkerSeparatorDemo = () => (
  <div className="flex w-full max-w-sm flex-col gap-section py-12">
    <Marker variant="separator">
      <MarkerContent>Today</MarkerContent>
    </Marker>
    <Marker variant="separator">
      <MarkerContent>Worked for 42s</MarkerContent>
    </Marker>
    <Marker variant="separator">
      <MarkerContent>Conversation compacted</MarkerContent>
    </Marker>
  </div>
);
