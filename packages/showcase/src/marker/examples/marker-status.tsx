import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@erbium/ui/components/marker";
import { Spinner } from "@erbium/ui/components/spinner";

export const MarkerStatusDemo = () => (
  <div className="flex w-full max-w-sm flex-col gap-section py-12">
    <Marker render={<output />}>
      <MarkerIcon>
        <Spinner />
      </MarkerIcon>
      <MarkerContent>Compacting conversation</MarkerContent>
    </Marker>
    <Marker variant="separator" render={<output />}>
      <MarkerIcon>
        <Spinner />
      </MarkerIcon>
      <MarkerContent>Running tests</MarkerContent>
    </Marker>
  </div>
);
