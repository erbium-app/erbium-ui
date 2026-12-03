import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@erbium/ui/components/message-scroller";
import * as React from "react";

const initialMessages = Array.from({ length: 12 }, (_, index) => ({
  id: `message-${index + 1}`,
  fromUser: index % 2 === 0,
  text:
    index % 2 === 0
      ? `Question ${index / 2 + 1}: How does this work?`
      : `Answer ${Math.ceil(index / 2)}: The scroller preserves your place as messages arrive.`,
}));

const Transcript = ({ messages }: { messages: typeof initialMessages }) => (
  <MessageScroller className="h-72 w-96 rounded-lg border">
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

const Commands = () => {
  const { scrollToStart, scrollToEnd, scrollToMessage } = useMessageScroller();

  return (
    <div className="flex gap-related">
      <Button
        size="sm"
        onClick={() => {
          scrollToStart();
        }}
        variant="outline"
      >
        First
      </Button>
      <Button
        size="sm"
        onClick={() => {
          scrollToMessage("message-6");
        }}
        variant="outline"
      >
        Message 6
      </Button>
      <Button
        size="sm"
        onClick={() => {
          scrollToEnd();
        }}
        variant="outline"
      >
        Latest
      </Button>
    </div>
  );
};

const Visibility = () => {
  const { currentAnchorId, visibleMessageIds } = useMessageScrollerVisibility();

  return (
    <p className="text-metadata text-muted-foreground tabular-nums">
      Current turn: {currentAnchorId ?? "none"} · Visible:{" "}
      {visibleMessageIds.length}
    </p>
  );
};

const Scrollable = () => {
  const { start, end } = useMessageScrollerScrollable();

  return (
    <p className="text-metadata text-muted-foreground">
      Can scroll up: {start ? "yes" : "no"} · down: {end ? "yes" : "no"}
    </p>
  );
};

export const Anchoring = () => {
  const [messages, setMessages] = React.useState(initialMessages);

  return (
    <MessageScrollerProvider>
      <div className="flex flex-col gap-group">
        <Button
          size="sm"
          onClick={() => {
            setMessages((current) => [
              ...current,
              {
                id: `message-${current.length + 1}`,
                fromUser: true,
                text: "A new anchored turn",
              },
            ]);
          }}
        >
          Add turn
        </Button>
        <Transcript messages={messages} />
      </div>
    </MessageScrollerProvider>
  );
};

export const PreviousContext = () => (
  <MessageScrollerProvider scrollPreviousItemPeek={64}>
    <Transcript messages={initialMessages} />
  </MessageScrollerProvider>
);

export const LoadHistory = () => {
  const [messages, setMessages] = React.useState(initialMessages);

  return (
    <MessageScrollerProvider>
      <div className="flex flex-col gap-group">
        <Button
          size="sm"
          onClick={() => {
            setMessages((current) => [
              {
                id: `older-${current.length}`,
                fromUser: false,
                text: "Earlier context loaded above the current conversation.",
              },
              ...current,
            ]);
          }}
        >
          Load earlier
        </Button>
        <Transcript messages={messages} />
      </div>
    </MessageScrollerProvider>
  );
};

export const Animation = () => {
  const [active, setActive] = React.useState(true);

  return (
    <MessageScrollerProvider>
      <div className="flex flex-col gap-group">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setActive((value) => !value);
          }}
        >
          {active ? "Pause" : "Resume"} animation
        </Button>
        <div className={active ? "animate-pulse" : ""}>
          <Transcript messages={initialMessages} />
        </div>
      </div>
    </MessageScrollerProvider>
  );
};

export const CommandControls = () => (
  <MessageScrollerProvider>
    <div className="flex flex-col gap-group">
      <Commands />
      <Transcript messages={initialMessages} />
    </div>
  </MessageScrollerProvider>
);

export const VisibilityState = () => (
  <MessageScrollerProvider>
    <div className="flex flex-col gap-group">
      <Visibility />
      <Transcript messages={initialMessages} />
    </div>
  </MessageScrollerProvider>
);

export const ScrollableState = () => (
  <MessageScrollerProvider>
    <div className="flex flex-col gap-group">
      <Scrollable />
      <Transcript messages={initialMessages} />
    </div>
  </MessageScrollerProvider>
);
