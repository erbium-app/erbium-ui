import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { Tabs, TabsList, TabsTrigger } from "@erbium/ui/components/tabs";
import { useState } from "react";

const positions = ["start", "end", "last-anchor"] as const;

type Position = (typeof positions)[number];

const messages = [
  { id: "first", fromUser: true, text: "How did activation change?" },
  { id: "answer", fromUser: false, text: "It rose 2% this month." },
  { id: "last", fromUser: true, text: "Where should we look next?" },
  {
    id: "reply",
    fromUser: false,
    text: "Start with the invite step. Teams create workspaces but wait to add collaborators. Compare drop-off by account size, check whether people who skip invites come back within a day, and review the copy on the first project screen.",
  },
];

export default function MessageScrollerOpeningPositionExample() {
  const [position, setPosition] = useState<Position>("last-anchor");

  return (
    <div className="grid w-80 gap-related">
      <Tabs
        value={position}
        onValueChange={(value: Position) => {
          setPosition(value);
        }}
      >
        <TabsList className="w-full">
          {positions.map((value) => (
            <TabsTrigger key={value} value={value}>
              {value}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {/* Remounting opens the transcript again, as reopening the thread would. */}
      <MessageScroller
        key={position}
        defaultScrollPosition={position}
        className="h-48 rounded-lg border"
      >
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
    </div>
  );
}
