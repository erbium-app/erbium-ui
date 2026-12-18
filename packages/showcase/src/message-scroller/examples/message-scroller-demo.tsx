import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";

const messages = Array.from({ length: 12 }, (_, index) => ({
  id: `message-${index}`,
  fromUser: index % 2 === 0,
  text: index % 2 === 0 ? `Question ${index / 2 + 1}` : "Here is the answer.",
}));

export default function MessageScrollerExample() {
  return (
    <MessageScroller className="h-72 w-80 rounded-lg border">
      <MessageScrollerViewport>
        <MessageScrollerContent className="gap-related p-4">
          {messages.map((message) => (
            <MessageScrollerItem
              key={message.id}
              messageId={message.id}
              scrollAnchor={message.fromUser}
            >
              <Message align={message.fromUser ? "end" : "start"}>
                <MessageContent>
                  <Bubble variant={message.fromUser ? "default" : "muted"}>
                    <BubbleContent>{message.text}</BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
            </MessageScrollerItem>
          ))}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      <MessageScrollerButton />
    </MessageScroller>
  );
}
