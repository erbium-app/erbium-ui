import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { useState } from "react";

const page = (from: number) =>
  Array.from({ length: 6 }, (_, index) => from + index);

export default function MessageScrollerLoadEarlierHistoryExample() {
  const [messages, setMessages] = useState(() => page(12));
  const first = messages[0] ?? 0;

  return (
    <MessageScroller className="h-72 w-80 rounded-lg border">
      <MessageScrollerViewport>
        <MessageScrollerContent className="gap-related p-4">
          <MessageScrollerItem messageId="load-earlier">
            <Button
              className="w-full"
              disabled={first === 0}
              size="sm"
              variant="ghost"
              onClick={() => {
                setMessages((current) => [...page(first - 6), ...current]);
              }}
            >
              Load earlier
            </Button>
          </MessageScrollerItem>
          {messages.map((number) => (
            <MessageScrollerItem key={number} messageId={`message-${number}`}>
              <Message>
                <MessageContent>
                  <Bubble variant="muted">
                    <BubbleContent>Message {number + 1}</BubbleContent>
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
