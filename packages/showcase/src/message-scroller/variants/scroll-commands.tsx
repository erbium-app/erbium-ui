import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerVisibility,
} from "@erbium/ui/components/message-scroller";

const turns = Array.from({ length: 6 }, (_, index) => `turn-${index + 1}`);

// The hooks read the scroller around them, so the controls sit inside `MessageScroller`.
const Controls = () => {
  const { scrollToMessage, scrollToEnd } = useMessageScroller();
  const { currentAnchorId } = useMessageScrollerVisibility();

  return (
    <div className="flex items-center gap-related">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          scrollToMessage("turn-1", { behavior: "smooth" });
        }}
      >
        Turn 1
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          scrollToEnd({ behavior: "smooth" });
        }}
      >
        Latest
      </Button>
      <span className="ms-auto text-metadata text-muted-foreground">
        {currentAnchorId ?? "—"}
      </span>
    </div>
  );
};

export default function MessageScrollerScrollCommandsExample() {
  return (
    <MessageScroller className="w-80 gap-related">
      <Controls />
      <MessageScrollerViewport className="h-64 rounded-lg border">
        <MessageScrollerContent className="gap-related p-4">
          {turns.map((id, index) => (
            <MessageScrollerItem key={id} messageId={id} scrollAnchor>
              <Message>
                <MessageContent>
                  <Bubble variant="muted">
                    <BubbleContent>
                      Turn {index + 1}. A prompt and the reply below it.
                    </BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
            </MessageScrollerItem>
          ))}
        </MessageScrollerContent>
      </MessageScrollerViewport>
    </MessageScroller>
  );
}
