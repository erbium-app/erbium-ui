import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@erbium/ui/components/marker";
import { Message, MessageContent } from "@erbium/ui/components/message";

export default function MessageBranchExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-section py-12">
      <Marker variant="separator">
        <MarkerIcon>
          <Icon name="git-branch" />
        </MarkerIcon>
        <MarkerContent>
          Branched from{" "}
          <Link to="." hash="usage">
            Release plan
          </Link>
        </MarkerContent>
      </Marker>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Plan it for the 2.0 release instead.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Marker variant="separator">
        <MarkerContent className="inline-flex items-center gap-related">
          Renamed Button to Action
          <Button size="xs" variant="outline">
            Restore
          </Button>
        </MarkerContent>
      </Marker>
    </div>
  );
}
