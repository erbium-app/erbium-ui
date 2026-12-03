import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@erbium/ui/components/marker";
import { toast } from "@erbium/ui/components/toast";

export default function MarkerLinkButtonExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-section py-12">
      <Marker
        aria-label="Choose option"
        render={<a aria-label="View details" href="#links-and-buttons" />}
      >
        <MarkerIcon>
          <Icon name="git-branch" />
        </MarkerIcon>
        <MarkerContent>View the pull request</MarkerContent>
      </Marker>
      <Marker
        aria-label="Choose option"
        render={
          <ButtonPrimitive
            aria-label="Choose option"
            className="transition-colors hover:text-foreground"
            onClick={() => {
              toast.add({ title: "You clicked the revert button" });
            }}
          />
        }
      >
        <MarkerIcon>
          <Icon name="rotate-ccw" />
        </MarkerIcon>
        <MarkerContent>Revert this change</MarkerContent>
      </Marker>
    </div>
  );
}
