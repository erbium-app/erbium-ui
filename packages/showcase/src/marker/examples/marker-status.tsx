import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@erbium/ui/components/marker";
import { Spinner } from "@erbium/ui/components/spinner";

export const MarkerStatusDemo = () => (
  <div className="flex w-full max-w-sm flex-col gap-8 py-12">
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
