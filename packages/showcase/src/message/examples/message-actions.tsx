import { CopyButton } from "@erbium/ui/blocks/copy-button";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageFooter,
} from "@erbium/ui/components/message";

export default function MessageActionsExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-section py-12">
      <Message>
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>
              The install failure is coming from the workspace package.
            </BubbleContent>
          </Bubble>
          <MessageActions>
            <MessageAction
              label="Copy"
              render={
                <CopyButton value="The install failure is coming from the workspace package." />
              }
            />
            <MessageAction label="Retry">
              <Icon name="refresh-ccw" />
            </MessageAction>
            <MessageAction label="Good response">
              <Icon name="thumbs-up" />
            </MessageAction>
            <MessageAction label="Bad response">
              <Icon name="thumbs-down" />
            </MessageAction>
            <MessageAction label="Fork from here" disabled>
              <Icon name="git-fork" />
            </MessageAction>
          </MessageActions>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Okay drop me a link. Taking a look...</BubbleContent>
          </Bubble>
          <MessageActions>
            <MessageAction label="Edit">
              <Icon name="pencil" />
            </MessageAction>
            <MessageAction label="Fork from here">
              <Icon name="git-fork" />
            </MessageAction>
          </MessageActions>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Okay drop me a link. Taking a look...</BubbleContent>
          </Bubble>
          <MessageFooter className="gap-related">
            <span className="font-normal text-error">Failed to send</span>
            <Button
              variant="ghost"
              size="icon-xs"
              title="Retry"
              aria-label="Retry"
            >
              <Icon name="refresh-ccw" />
            </Button>
          </MessageFooter>
        </MessageContent>
      </Message>
    </div>
  );
}
